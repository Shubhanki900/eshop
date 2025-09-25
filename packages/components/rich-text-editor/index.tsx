'use client';

import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
  FC,
} from 'react';
import 'react-quill-new/dist/quill.snow.css';

type RichTextEditorProps = {
  value: string;
  onChange: (content: string) => void;
};

const RichTextEditor: FC<RichTextEditorProps> = ({ value, onChange }) => {
  const [editorValue, setEditorValue] = useState(value || '');
  const [mounted, setMounted] = useState(false);
  const [ReactQuill, setReactQuill] = useState<any>(null);
  const quillRef = useRef(false);

  useEffect(() => {
    setMounted(true);

    // Dynamically import ReactQuill only on the client side
    const loadQuill = async () => {
      const { default: RQ } = await import('react-quill-new');
      setReactQuill(() => RQ);
    };

    loadQuill();
  }, []);

  // Sync external value to internal state
  useEffect(() => {
    setEditorValue(value || '');
  }, [value]);

  // Remove extra toolbars
  useEffect(() => {
    if (!quillRef.current && typeof window !== 'undefined' && mounted && ReactQuill) {
      quillRef.current = true;

      setTimeout(() => {
        document
          .querySelectorAll('.ql-toolbar')
          .forEach((toolbar, index) => {
            if (index > 0) toolbar.remove();
          });
      }, 100);
    }
  }, [mounted, ReactQuill]);

  const handleEditorChange = useCallback(
    (content: string) => {
      setEditorValue(content);
      onChange(content);
    },
    [onChange]
  );

  if (!mounted || !ReactQuill) {
    return (
      <div className="relative">
        <div className="h-64 bg-gray-800 animate-pulse rounded border border-gray-700" />
      </div>
    );
  }

  return (
    <div className="relative">
      <ReactQuill
        theme="snow"
        value={editorValue}
        onChange={handleEditorChange}
        modules={{
          toolbar: [
            [{ font: [] }],
            [{ header: [1, 2, 3, 4, 5, 6, false] }],
            [{ size: ['small', false, 'large', 'huge'] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ color: [] }, { background: [] }],
            [{ script: 'sub' }, { script: 'super' }],
            [{ list: 'ordered' }, { list: 'bullet' }],
            [{ indent: '-1' }, { indent: '+1' }],
            [{ align: [] }],
            ['blockquote', 'code-block'],
            ['link', 'image', 'video'],
            ['clean'],
          ],
        }}
        placeholder="Write a detailed product description here..."
        className="bg-transparent border border-gray-700 text-white rounded-md"
        style={{ minHeight: '250px' }}
      />

      <style>{`
        .ql-toolbar {
          background: transparent;
          border-color: #444;
        }
        .ql-container {
          background: transparent !important;
          border-color: #444;
          color: white;
        }
        .ql-picker {
          color: white !important;
        }
        .ql-editor {
          min-height: 200px;
        }
        .ql-editor.ql-blank::before {
          color: #aaa !important;
        }
        .ql-picker-options {
          background: #333 !important;
          color: white !important;
        }
        .ql-picker-item {
          color: white !important;
        }
        .ql-stroke {
          stroke: white !important;
        }
      `}</style>
    </div>
  );
};

export default RichTextEditor;
