import { errorHandling, telemetryData } from "./utils/middleware";

// 安全的文件类型白名单
const ALLOWED_MIME_TYPES = {
    // 图片类型
    'image/jpeg': 'sendPhoto',
    'image/png': 'sendPhoto',
    'image/webp': 'sendPhoto',
    'image/gif': 'sendPhoto',
    'image/bmp': 'sendPhoto',
    'image/tiff': 'sendPhoto',
    'image/svg+xml': 'sendPhoto',
    // 音频类型
    'audio/mpeg': 'sendAudio',
    'audio/wav': 'sendAudio',
    'audio/aac': 'sendAudio',
    'audio/ogg': 'sendAudio',
    'audio/flac': 'sendAudio',
    'audio/m4a': 'sendAudio',
    'audio/webm': 'sendAudio',
    // 视频类型
    'video/mp4': 'sendVideo',
    'video/webm': 'sendVideo',
    'video/quicktime': 'sendVideo',
    'video/x-msvideo': 'sendVideo',
    'video/x-matroska': 'sendVideo',
    'video/mpeg': 'sendVideo',
    'video/ogg': 'sendVideo',
};

// 安全的文件扩展名白名单
const ALLOWED_EXTENSIONS = new Set([
    'jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'tiff', 'tif', 'svg',
    'mp3', 'wav', 'aac', 'ogg', 'flac', 'm4a', 'weba', 'webm',
    'mp4', 'webm', 'mov', 'avi', 'mkv', 'mpeg', 'ogv'
]);

// 文件大小限制（单位：字节）
const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
const MIN_FILE_SIZE = 1; // 最小1字节

export async function onRequestPost(context) {
    const { request, env } = context;

    try {
        const clonedRequest = request.clone();
        const formData = await clonedRequest.formData();

        await errorHandling(context);
        telemetryData(context);

        const uploadFile = formData.get('file');
        if (!uploadFile) {
            throw new Error('No file uploaded');
        }

        const fileName = uploadFile.name;
        const fileExtension = fileName.split('.').pop().toLowerCase();
        const fileSize = uploadFile.size;
        const mimeType = uploadFile.type || 'application/octet-stream';

        // 验证文件扩展名
        if (!ALLOWED_EXTENSIONS.has(fileExtension)) {
            throw new Error(`File type .${fileExtension} is not allowed. Only image, audio, and video files are accepted.`);
        }

        // 验证MIME类型
        if (!ALLOWED_MIME_TYPES[mimeType]) {
            throw new Error(`MIME type "${mimeType}" is not allowed. Only specific image, audio, and video formats are accepted.`);
        }

        // 验证文件大小
        if (fileSize < MIN_FILE_SIZE) {
            throw new Error('File size is too small');
        }

        if (fileSize > MAX_FILE_SIZE) {
            throw new Error(`File size exceeds maximum limit of ${MAX_FILE_SIZE / (1024 * 1024)}MB`);
        }

        const telegramFormData = new FormData();
        telegramFormData.append("chat_id", env.TG_Chat_ID);

        // 选择合适的上传方式
        const apiEndpoint = ALLOWED_MIME_TYPES[mimeType];
        const apiMethodMap = {
            'sendPhoto': 'photo',
            'sendAudio': 'audio',
            'sendVideo': 'video',
        };

        const fieldName = apiMethodMap[apiEndpoint] || 'document';
        telegramFormData.append(fieldName, uploadFile);

        const result = await sendToTelegram(telegramFormData, apiEndpoint, env);

        if (!result.success) {
            throw new Error(result.error);
        }

        const fileId = getFileId(result.data);

        if (!fileId) {
            throw new Error('Failed to get file ID');
        }

        // 将文件信息保存到 KV 存储
        if (env.img_url) {
            await env.img_url.put(`${fileId}.${fileExtension}`, "", {
                metadata: {
                    TimeStamp: Date.now(),
                    ListType: "None",
                    Label: "None",
                    liked: false,
                    fileName: fileName,
                    fileSize: fileSize,
                    uploadedAt: new Date().toISOString(),
                }
            });
        }

        return new Response(
            JSON.stringify([{ 'src': `/file/${fileId}.${fileExtension}` }]),
            {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
            }
        );
    } catch (error) {
        console.error('Upload error:', error);
        return new Response(
            JSON.stringify({ error: error.message }),
            {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            }
        );
    }
}

function getFileId(response) {
    if (!response.ok || !response.result) return null;

    const result = response.result;
    if (result.photo) {
        return result.photo.reduce((prev, current) =>
            (prev.file_size > current.file_size) ? prev : current
        ).file_id;
    }
    if (result.video) return result.video.file_id;
    if (result.audio) return result.audio.file_id;

    return null;
}

async function sendToTelegram(formData, apiEndpoint, env, retryCount = 0) {
    const MAX_RETRIES = 2;
    const apiUrl = `https://api.telegram.org/bot${env.TG_Bot_Token}/${apiEndpoint}`;

    try {
        const response = await fetch(apiUrl, { method: "POST", body: formData });
        const responseData = await response.json();

        if (response.ok) {
            return { success: true, data: responseData };
        }

        // 失败时重试
        if (retryCount < MAX_RETRIES) {
            console.log(`Upload failed, retrying... (attempt ${retryCount + 1}/${MAX_RETRIES})`);
            await new Promise(resolve => setTimeout(resolve, 1000 * (retryCount + 1)));
            return await sendToTelegram(formData, apiEndpoint, env, retryCount + 1);
        }

        return {
            success: false,
            error: responseData.description || 'Upload to Telegram failed'
        };
    } catch (error) {
        console.error('Network error:', error);
        if (retryCount < MAX_RETRIES) {
            await new Promise(resolve => setTimeout(resolve, 1000 * (retryCount + 1)));
            return await sendToTelegram(formData, apiEndpoint, env, retryCount + 1);
        }
        return { success: false, error: 'Network error occurred' };
    }
}