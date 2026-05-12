import { useState, useRef, useEffect } from 'react';

interface MoreMenuItem {
  id: string;
  label: string;
  icon: string;
  action: () => void;
  disabled?: boolean;
}

interface MoreMenuProps {
  items: MoreMenuItem[];
}

export default function MoreMenu({ items }: MoreMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="more-menu-wrapper" ref={ref}>
      <button className="btn-more" onClick={() => setOpen(!open)} title="更多">
        ⋯
      </button>
      {open && (
        <div className="more-menu">
          {items.map((item) => (
            <button
              key={item.id}
              className={`more-menu-item${item.disabled ? ' more-menu-item-disabled' : ''}`}
              onClick={() => {
                if (!item.disabled) {
                  item.action();
                  setOpen(false);
                }
              }}
            >
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
