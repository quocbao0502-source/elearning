import type { CustomMediaBlock, MediaBlockPlacement } from '../../types/quiz';

interface CustomBlocksRendererProps {
  blocks: CustomMediaBlock[];
  placement: MediaBlockPlacement;
  className?: string;
}

export function CustomBlocksRenderer({
  blocks,
  placement,
  className = '',
}: CustomBlocksRendererProps) {
  const visibleBlocks = blocks.filter(
    (b) => b.isVisible && b.placement === placement
  );

  if (visibleBlocks.length === 0) return null;

  return (
    <div className={`space-y-4 ${className}`}>
      {visibleBlocks.map((block) => (
        <div
          key={block.id}
          className="evn-orbit-card evn-orbit-spectrum evn-orbit-sm rounded-2xl border bg-white/95 p-5 shadow-xs backdrop-blur-xs sm:p-6"
        >
          <span aria-hidden="true" className="evn-orbit-ring" />
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            {block.imageUrl && (
              <div className="shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-50 md:max-w-xs">
                <img
                  src={block.imageUrl}
                  alt={block.title || 'Hình ảnh minh họa'}
                  className="max-h-56 w-full object-contain"
                />
              </div>
            )}

            {(block.title || block.description) && (
              <div className="flex-1">
                {block.title && (
                  <h3 className="text-lg font-bold text-slate-900">
                    {block.title}
                  </h3>
                )}
                {block.description && (
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                    {block.description}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
