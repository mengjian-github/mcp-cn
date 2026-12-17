// 由 next.config.js 在构建时固定，服务端和浏览器使用同一个值。
// 不从请求头、URL、主机名或凭据是否存在推断预览模式。
export const isPreview = process.env.MCP_DIRECTORY_PREVIEW === '1';
