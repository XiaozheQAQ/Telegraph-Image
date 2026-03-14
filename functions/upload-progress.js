// 上传进度跟踪API
// 用于存储和查询上传进度信息

import { errorHandling } from "./utils/middleware";

// 简单的内存存储（生产环境应使用数据库或KV存储）
const uploadSessions = new Map();

export async function onRequestPost(context) {
    const { request, env } = context;

    try {
        const { action, sessionId, progress, total, fileName } = await request.json();

        if (!action || !sessionId) {
            throw new Error('Missing required fields');
        }

        if (action === 'start') {
            // 创建新的上传会话
            uploadSessions.set(sessionId, {
                fileName: fileName || '',
                progress: 0,
                total: total || 0,
                startTime: Date.now(),
                status: 'uploading'
            });

            return new Response(
                JSON.stringify({ success: true, message: 'Upload session started' }),
                { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
        }

        if (action === 'update') {
            // 更新上传进度
            const session = uploadSessions.get(sessionId);
            if (!session) {
                throw new Error('Upload session not found');
            }

            session.progress = progress;
            session.total = total;
            session.lastUpdate = Date.now();

            return new Response(
                JSON.stringify({
                    success: true,
                    progress: progress,
                    total: total,
                    percentage: total > 0 ? Math.round((progress / total) * 100) : 0
                }),
                { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
        }

        if (action === 'complete') {
            // 完成上传
            const session = uploadSessions.get(sessionId);
            if (session) {
                session.status = 'completed';
                session.completedTime = Date.now();
            }

            return new Response(
                JSON.stringify({ success: true, message: 'Upload completed' }),
                { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
        }

        if (action === 'error') {
            // 上传失败
            const session = uploadSessions.get(sessionId);
            if (session) {
                session.status = 'error';
                session.error = request.error || 'Unknown error';
            }

            return new Response(
                JSON.stringify({ success: true, message: 'Error recorded' }),
                { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
        }

        throw new Error('Invalid action');
    } catch (error) {
        console.error('Upload progress error:', error);
        return new Response(
            JSON.stringify({ error: error.message }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
    }
}

export async function onRequestGet(context) {
    const { request } = context;
    const url = new URL(request.url);
    const sessionId = url.searchParams.get('sessionId');

    if (!sessionId) {
        return new Response(
            JSON.stringify({ error: 'Missing sessionId' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
    }

    const session = uploadSessions.get(sessionId);
    if (!session) {
        return new Response(
            JSON.stringify({ error: 'Session not found' }),
            { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
    }

    const percentage = session.total > 0 ? Math.round((session.progress / session.total) * 100) : 0;

    return new Response(
        JSON.stringify({
            fileName: session.fileName,
            progress: session.progress,
            total: session.total,
            percentage: percentage,
            status: session.status,
            elapsedTime: Date.now() - session.startTime
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
}
