import React, { useState, useRef } from 'react';
import { PlusIcon, TrashIcon, Bars3Icon } from '@heroicons/react/24/outline';
import { CustomField } from '@/types';

interface DynamicFieldManagerProps {
  fields: CustomField[];
  onChange: (fields: CustomField[]) => void;
  label?: string;
  placeholder?: {
    label: string;
    value: string;
  };
}

const DynamicFieldManager: React.FC<DynamicFieldManagerProps> = ({
  fields,
  onChange,
  label = '自訂欄位',
  placeholder = { label: '欄位名稱', value: '欄位內容' }
}) => {
  const [draggedItemIndex, setDraggedItemIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const dragCounter = useRef(0);

  const handleAddField = () => {
    const newField: CustomField = {
      id: Date.now().toString(),
      label: '',
      value: ''
    };
    onChange([...fields, newField]);
  };

  const handleRemoveField = (id: string) => {
    onChange(fields.filter(field => field.id !== id));
  };

  const handleFieldChange = (id: string, key: 'label' | 'value', value: string) => {
    onChange(
      fields.map(field =>
        field.id === id ? { ...field, [key]: value } : field
      )
    );
  };

  // 拖曳功能
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedItemIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnter = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    dragCounter.current++;
    if (draggedItemIndex !== null && draggedItemIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    dragCounter.current--;
    if (dragCounter.current === 0) {
      setDragOverIndex(null);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    dragCounter.current = 0;
    
    if (draggedItemIndex === null || draggedItemIndex === dropIndex) {
      setDraggedItemIndex(null);
      setDragOverIndex(null);
      return;
    }

    const newFields = [...fields];
    const draggedItem = newFields[draggedItemIndex];
    
    // 移除拖曳的項目
    newFields.splice(draggedItemIndex, 1);
    
    // 在新位置插入
    const adjustedDropIndex = draggedItemIndex < dropIndex ? dropIndex - 1 : dropIndex;
    newFields.splice(adjustedDropIndex, 0, draggedItem);
    
    onChange(newFields);
    setDraggedItemIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedItemIndex(null);
    setDragOverIndex(null);
    dragCounter.current = 0;
  };

  // 編號排序功能
  const handleOrderChange = (id: string, newOrder: string) => {
    const orderNum = parseInt(newOrder);
    if (isNaN(orderNum) || orderNum < 1 || orderNum > fields.length) {
      return;
    }

    const currentIndex = fields.findIndex(field => field.id === id);
    const newIndex = orderNum - 1;

    if (currentIndex === newIndex) return;

    const newFields = [...fields];
    const [movedItem] = newFields.splice(currentIndex, 1);
    newFields.splice(newIndex, 0, movedItem);
    
    onChange(newFields);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <label className="block text-sm font-medium text-gray-700">
          {label}
        </label>
        <button
          type="button"
          onClick={handleAddField}
          className="inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-primary-700 bg-primary-100 hover:bg-primary-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
        >
          <PlusIcon className="h-4 w-4 mr-1" />
          新增欄位
        </button>
      </div>

      <div className="space-y-3">
        {fields.map((field, index) => (
          <div 
            key={field.id} 
            className={`flex space-x-2 p-2 rounded-lg transition-all ${
              dragOverIndex === index ? 'bg-primary-50 ring-2 ring-primary-500' : ''
            } ${draggedItemIndex === index ? 'opacity-50' : ''}`}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragEnter={(e) => handleDragEnter(e, index)}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, index)}
            onDragEnd={handleDragEnd}
          >
            {/* 拖曳把手 */}
            <div className="flex items-center cursor-move text-gray-400 hover:text-gray-600">
              <Bars3Icon className="h-5 w-5" />
            </div>
            
            {/* 順序編號輸入 */}
            <input
              type="number"
              min="1"
              max={fields.length}
              value={index + 1}
              onChange={(e) => handleOrderChange(field.id!, e.target.value)}
              className="w-16 text-center border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
              title="輸入編號以調整順序"
            />
            
            <input
              type="text"
              value={field.label}
              onChange={(e) => handleFieldChange(field.id!, 'label', e.target.value)}
              placeholder={placeholder.label}
              className="flex-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
            />
            <input
              type="text"
              value={field.value}
              onChange={(e) => handleFieldChange(field.id!, 'value', e.target.value)}
              placeholder={placeholder.value}
              className="flex-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
            />
            <button
              type="button"
              onClick={() => handleRemoveField(field.id!)}
              className="inline-flex items-center p-2 border border-transparent rounded-md text-red-600 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            >
              <TrashIcon className="h-5 w-5" />
            </button>
          </div>
        ))}

        {fields.length === 0 && (
          <div className="text-center py-6 bg-gray-50 rounded-md">
            <p className="text-sm text-gray-500">尚未新增任何自訂欄位</p>
            <p className="text-xs text-gray-400 mt-1">點擊上方按鈕開始新增</p>
          </div>
        )}
        
        {fields.length > 0 && (
          <div className="mt-2 text-xs text-gray-500">
            <p>提示：拖曳 ☰ 圖示或輸入編號來調整欄位順序</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DynamicFieldManager;