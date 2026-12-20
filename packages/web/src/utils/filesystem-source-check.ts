/**
 * Filesystem 来源核对示例（结论先行）
 *
 * 结论：同名的「文件服务」要看来源，必须用项目维护方官方文档里的包名去核对，
 * 绝不能凭显示名称（如“Filesystem”“文件系统”）判断。
 *
 * 本数据是首页 Filesystem 区块的唯一内容实例，不与其它示例重复。
 */

export interface SourceCheckStep {
  title: string;
  description: string;
}

export interface FilesystemSourceCheckExample {
  id: string;
  slug: string;
  title: string;
  conclusion: string;
  steps: SourceCheckStep[];
  returnEntry: { label: string; href: string };
  links: {
    project: { label: string; url: string };
    publisher: { label: string; url: string };
    package: { label: string; url: string };
  };
}

const officialRepo = 'https://github.com/modelcontextprotocol/servers';
const filesystemRepo = `${officialRepo}/tree/main/src/filesystem`;
const packageName = '@modelcontextprotocol/server-filesystem';
const packageUrl = `https://www.npmjs.com/package/${packageName}`;

export const filesystemSourceCheckExample: FilesystemSourceCheckExample = {
  id: 1,
  slug: 'filesystem-source-check',
  title: '同名的文件服务，怎么核对来源？',
  conclusion:
    '先说结论：核对来源要从项目维护方的官方文档反查包名（@modelcontextprotocol/server-filesystem），不凭显示名称判断。',
  steps: [
    {
      title: '进入官方参考服务器仓库',
      description:
        '从 MCP 官方参考服务器仓库（modelcontextprotocol/servers）进入 Filesystem 目录：https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem',
    },
    {
      title: '对照文档包名与包页面',
      description:
        '在 Filesystem 目录的说明中找到包名 @modelcontextprotocol/server-filesystem，与 npm 包页面（https://www.npmjs.com/package/@modelcontextprotocol/server-filesystem）逐字对照，确认发布方为 modelcontextprotocol。',
    },
    {
      title: '不一致时回项目文档确认',
      description:
        '如果文档包名与包页面的名称或发布方不一致，先回到项目维护方的官方文档确认，再决定是否使用，不凭显示名称或第三方转载判断。',
    },
  ],
  returnEntry: {
    label: '返回「文件操作」搜索',
    href: '/home?keywords=文件操作',
  },
  links: {
    project: { label: 'MCP 官方参考服务器项目', url: officialRepo },
    publisher: {
      label: '发布方 modelcontextprotocol',
      url: 'https://www.npmjs.com/~modelcontextprotocol',
    },
    package: { label: packageName, url: packageUrl },
  },
} as FilesystemSourceCheckExample;

export default filesystemSourceCheckExample;
