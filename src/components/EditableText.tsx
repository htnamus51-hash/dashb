import React, { useState, useEffect, useRef } from 'react';

interface EditableTextProps {
  value: string;
  onSave: (value: string) => void;
  className?: string;
  placeholder?: string;
  isEditable?: boolean;
  type?: 'text' | 'password';
}

export const EditableText: React.FC<EditableTextProps> = ({
  value,
  onSave,
  className = '',
  placeholder = '--',
  isEditable = false,
  type = 'text',
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [tempValue, setTempValue] = useState(value || '');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTempValue(value || '');
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    setIsEditing(false);
    // Do not persist placeholder text into the model. If the user clears the
    // input, save an empty string. This avoids storing UI placeholders as data.
    const finalValue = tempValue.trim();
    if (finalValue !== value) onSave(finalValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setTempValue(value);
      setIsEditing(false);
    }
  };

  const alignLeft = className.includes('text-left') || className.includes('justify-start');
  const alignRight = className.includes('text-right') || className.includes('justify-end');

  if (!isEditable) {
    const justifyClass = alignLeft ? 'justify-start text-left' : alignRight ? 'justify-end text-right' : 'justify-center text-center';
    return (
      <span
        className={`inline-flex items-center ${justifyClass} h-[28px] leading-[28px] w-full text-xs ${className}`}
        title={value || placeholder}
      >
        {type === 'password' ? (value ? '•'.repeat(Math.max(3, value.length)) : placeholder) : (value || placeholder)}
      </span>
    );
  }

  return (
    <div
      className={`inline-flex items-center ${alignLeft ? 'justify-start text-left' : alignRight ? 'justify-end text-right' : 'justify-center text-center'} h-[28px] w-full text-xs ${className}`}
      onClick={(e) => {
        e.stopPropagation();
        setIsEditing(true);
      }}
    >
      {isEditing ? (
        <input
          ref={inputRef}
          type={type}
          value={tempValue}
          onChange={(e) => setTempValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleSave}
          className={`bg-transparent border-b border-[#D4A574] text-white text-xs ${alignLeft ? 'text-left' : alignRight ? 'text-right' : 'text-center'} focus:outline-none h-[24px] leading-[24px] w-[90%]`}
        />
      ) : (
        <span className={`cursor-pointer hover:text-[#D4A574] truncate w-full h-[24px] leading-[24px] ${alignLeft ? 'text-left' : alignRight ? 'text-right' : 'text-center'}`}>
          {value || placeholder}
        </span>
      )}
    </div>
  );
};
