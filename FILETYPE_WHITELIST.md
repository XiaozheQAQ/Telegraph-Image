# 文件类型白名单配置参考

## ✅ 允许的文件类型

### 图片格式 (JPEG, PNG, WebP, GIF, BMP, TIFF, SVG)
```
MIME类型              扩展名
image/jpeg           .jpg, .jpeg
image/png            .png
image/webp           .webp
image/gif            .gif
image/bmp            .bmp
image/tiff           .tiff, .tif
image/svg+xml        .svg
```

### 音频格式 (MP3, WAV, AAC, OGG, FLAC, M4A)
```
MIME类型              扩展名
audio/mpeg           .mp3
audio/wav            .wav
audio/aac            .aac
audio/ogg            .ogg
audio/flac           .flac
audio/m4a            .m4a
audio/webm           .weba, .webm
```

### 视频格式 (MP4, WebM, MOV, AVI, MKV)
```
MIME类型              扩展名
video/mp4            .mp4
video/webm           .webm
video/quicktime      .mov
video/x-msvideo      .avi
video/x-matroska     .mkv
video/mpeg           .mpeg
video/ogg            .ogv
```

---

## ❌ 被拒绝的危险文件

### 可执行文件
- `.exe` - Windows 可执行文件
- `.dll` - Windows 动态库
- `.com` - 可执行文件
- `.scr` - Windows 屏保

### 脚本文件
- `.sh` - Shell 脚本
- `.bash` - Bash 脚本
- `.ps1`, `.ps2` - PowerShell 脚本
- `.py` - Python 脚本
- `.js` - JavaScript 脚本
- `.vbs`, `.vbe` - VBScript

### 批处理文件
- `.bat` - Windows 批处理
- `.cmd` - Windows 命令
- `.msi` - Windows 安装程序

### 压缩/归档
- `.zip` - ZIP 压缩
- `.rar` - RAR 压缩
- `.7z` - 7-Zip 压缩
- `.tar` - TAR 归档

### 其他危险类型
- `.jar` - Java 归档
- `.app` - macOS 应用
- `.apk` - Android 应用
- `.deb` - Debian 包
- `.dmg` - macOS 磁盘镜像

---

## 📋 配置修改指南

如需添加新的允许文件类型，修改 `functions/upload.js`：

### 1. 添加 MIME 类型
编辑 `ALLOWED_MIME_TYPES` 对象：
```javascript
const ALLOWED_MIME_TYPES = {
    // ... 现有类型 ...
    'application/custom': 'sendDocument',  // 新增
};
```

### 2. 添加文件扩展名
编辑 `ALLOWED_EXTENSIONS` Set：
```javascript
const ALLOWED_EXTENSIONS = new Set([
    // ... 现有扩展名 ...
    'custom',  // 新增
]);
```

### 3. 调整文件大小限制
编辑大小常量：
```javascript
const MAX_FILE_SIZE = 200 * 1024 * 1024; // 改为 200MB
```

---

## 🔒 安全最佳实践

1. **保守原则**: 采用白名单制，默认拒绝
2. **双重检查**: 同时检查扩展名和 MIME 类型
3. **定期审查**: 定期检查日志中被拒绝的文件类型
4. **监控异常**: 如果大量某类文件被拒绝，可能是攻击
5. **用户教育**: 向用户解释为什么某些文件被拒绝
