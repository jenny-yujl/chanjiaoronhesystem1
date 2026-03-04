import React, { useRef, useState } from 'react';
import api from '../../lib/api-client';
import { Button } from './Button';

interface ImageUploadProps {
  value?: string;
  onChange?: (url: string) => void;
  label?: string;
  className?: string; // Add className prop support
  onUploadSuccess?: (url: string) => void; // Add onUploadSuccess prop support
}

export const ImageUpload: React.FC<ImageUploadProps> = ({ value, onChange, label, className, onUploadSuccess }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      // Use standard api client which handles baseURL and auth token
      const res = await api.post('/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // Handle the case where the backend returns a full URL like http://localhost:8081/uploads/...
      // but in dev environment, the browser is on localhost:3000.
      // We can strip the domain to make it relative, allowing it to go through the proxy.
      let url = res.data.url;
      if (url && url.startsWith('http://localhost:8081')) {
          url = url.replace('http://localhost:8081', '');
      }
      
      onChange?.(url);
      if (onUploadSuccess) {
        onUploadSuccess(url);
      }
    } catch (error: any) {
      console.error('Upload failed', error);
      const msg = error.response?.data?.error || '图片上传失败，请重试';
      alert(msg);
    } finally {
      setIsUploading(false);
      // Reset input so same file can be selected again if needed
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className={`space-y-2 ${className || ''}`}>
      {label && <label className="block text-sm font-medium text-gray-700">{label}</label>}
      <div className="flex items-center gap-4">
        {value ? (
          <div className="relative w-20 h-20 rounded-lg border border-gray-200 overflow-hidden group shrink-0">
            <img src={value} alt="Preview" className="w-full h-full object-cover bg-white" />
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <button 
                    onClick={() => onChange?.('')}
                    className="text-white text-xs hover:underline"
                >
                    删除
                </button>
            </div>
          </div>
        ) : (
          <div className="w-20 h-20 rounded-lg border-2 border-dashed border-gray-200 flex items-center justify-center bg-gray-50 text-gray-400 shrink-0">
            <span className="text-xs">无图片</span>
          </div>
        )}
        
        <div>
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept="image/*"
            />
            <Button 
                type="button" 
                variant="outline" 
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
            >
                {isUploading ? '上传中...' : '选择图片'}
            </Button>
            <p className="text-xs text-gray-500 mt-1">支持 JPG, PNG, GIF</p>
        </div>
      </div>
    </div>
  );
};
