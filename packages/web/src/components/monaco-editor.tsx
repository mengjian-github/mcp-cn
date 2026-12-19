'use client';

import dynamic from 'next/dynamic';
import { FC } from 'react';
import { type EditorProps } from '@monaco-editor/react';
import { isPreview } from '@/lib/preview/mode';

const MonacoEditor = dynamic(
  () => {
    if (isPreview || typeof window === 'undefined') {
      return Promise.resolve(() => null);
    }
    return import('@monaco-editor/react').then((mod) => {
      const { default: Editor } = mod;
      return (props: EditorProps) => (
        <Editor
          {...props}
          loading={
            <div className="w-full h-full flex items-center justify-center bg-gray-50">
              <div className="w-8 h-8 border-4 border-t-blue-500 border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
            </div>
          }
        />
      );
    });
  },
  {
    ssr: false,
  }
);

export const ClientMonacoEditor: FC<EditorProps> = (props) => {
  if (isPreview) {
    return <pre className="overflow-auto whitespace-pre-wrap break-all p-4 text-sm">{props.value ?? props.defaultValue ?? ''}</pre>;
  }
  return <MonacoEditor {...props} />;
}; 