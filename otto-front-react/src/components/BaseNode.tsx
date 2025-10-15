import React, { useContext } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Trash2, Settings } from 'lucide-react';

interface OutputHandle {
  id: string;
  position: Position;
  style?: Record<string, string>;
}

interface BaseNodeProps {
  id: string;
  data: any;
  colorClass?: string;
  icon?: React.ComponentType<{ className?: string }> | string;
  minWidth?: number;
  deletable?: boolean;
  showInput?: boolean;
  showOutput?: boolean;
  outputHandles?: OutputHandle[];
  useCICDOutputs?: boolean;
  cicdOutputConfig?: {
    showSuccess?: boolean;
    showFailed?: boolean;
    successColor?: string;
    failedColor?: string;
  };
  children?: React.ReactNode;
  onDelete?: (nodeId: string) => void;
}

// Context for passing delete handler
const DeleteNodeContext = React.createContext<((nodeId: string) => void) | undefined>(undefined);

export const useDeleteNode = () => useContext(DeleteNodeContext);

const BaseNode: React.FC<BaseNodeProps> = ({
  id,
  data,
  colorClass = 'bg-blue-500',
  icon = Settings,
  minWidth = 200,
  deletable = true,
  showInput = true,
  showOutput = false,
  outputHandles = [],
  useCICDOutputs = false,
  cicdOutputConfig = {
    showSuccess: true,
    showFailed: true,
    successColor: '#10b981',
    failedColor: '#ef4444'
  },
  children,
  onDelete
}) => {
  const deleteNodeHandler = onDelete || useDeleteNode();
  
  const label = data?.label || 'Unknown Node';
  const description = data?.description || '';

  const handleDelete = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (deleteNodeHandler) {
      deleteNodeHandler(id);
    } else {
      console.log('Delete node (no handler):', id);
    }
  };

  const renderIcon = () => {
    if (typeof icon === 'string') {
      return <span className="text-lg">{icon}</span>;
    } else if (icon) {
      const IconComponent = icon;
      return <IconComponent className="h-4 w-4 text-white" />;
    }
    return null;
  };

  return (
    <div className="relative" style={{ minWidth: `${minWidth}px` }}>
      {/* Input Handle */}
      {showInput && (
        <Handle
          type="target"
          position={Position.Top}
          style={{ background: '#555', width: '12px', height: '12px' }}
        />
      )}

      {/* Node Body */}
      <div className="overflow-hidden rounded-lg border border-gray-300 bg-white shadow-sm">
        {/* Header */}
        <div className={`drag-handle flex items-center justify-between px-3 py-2 ${colorClass} cursor-grab text-white`}>
          <div className="flex items-center gap-2">
            {renderIcon()}
            <span className="text-sm font-medium">{label}</span>
          </div>

          {deletable && (
            <button
              onClick={handleDelete}
              className="rounded p-1 transition-colors hover:bg-white/20"
              title="Delete node"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Content */}
        <div className="bg-white p-3">
          {description && (
            <p className="mb-2 text-xs text-gray-600">{description}</p>
          )}
          {children}
        </div>
      </div>

      {/* Output Handles */}
      {showOutput && (
        <Handle
          type="source"
          position={Position.Bottom}
          id="default"
          style={{ background: '#555', width: '12px', height: '12px' }}
        />
      )}

      {/* Custom Output Handles */}
      {outputHandles.map((handle) => (
        <Handle
          key={handle.id}
          type="source"
          position={handle.position}
          id={handle.id}
          style={handle.style}
        />
      ))}

      {/* CI/CD Success/Failed Outputs */}
      {useCICDOutputs && (
        <>
          {cicdOutputConfig.showSuccess && (
            <Handle
              type="source"
              position={Position.Bottom}
              id="success"
              style={{
                background: cicdOutputConfig.successColor,
                width: '12px',
                height: '12px',
                left: '25%'
              }}
            />
          )}
          {cicdOutputConfig.showFailed && (
            <Handle
              type="source"
              position={Position.Bottom}
              id="failed"
              style={{
                background: cicdOutputConfig.failedColor,
                width: '12px',
                height: '12px',
                left: '75%'
              }}
            />
          )}
        </>
      )}
    </div>
  );
};

export default BaseNode;
