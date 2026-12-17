"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { IconButton } from "./IconButton";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** 하단 고정 영역 (적용·초기화 버튼 등) */
  footer?: ReactNode;
  className?: string;
};

/**
 * 데스크톱은 가운데 모달, 모바일(640px 미만)은 아래에서 올라오는 시트.
 * 네이티브 <dialog>를 써서 ESC 닫기·포커스 가두기를 브라우저에 맡긴다.
 */
export function Modal({ open, onClose, title, children, footer, className }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  // 화면 정리 때 닫은 것인지. 이때 나는 close 이벤트는 부모의 onClose로 넘기지 않는다
  const silentClose = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    // 화면을 떠나면(언마운트, 또는 이동 후 이전 화면이 숨겨질 때) 열린 dialog를 닫는다.
    // 닫지 않으면 숨은 화면의 모달이 최상위 레이어에 남아 새 화면을 클릭할 수 없다.
    // 다시 보이면 이 effect가 다시 돌면서 열린다.
    return () => {
      if (dialog.open) {
        silentClose.current = true;
        dialog.close();
      }
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={(e) => {
        // React 는 안쪽 dialog(겹쳐 띄운 모달)의 close 도 바깥으로 올려 보낸다. 내 것만 처리한다
        if (e.target !== e.currentTarget) return;
        if (silentClose.current) {
          silentClose.current = false;
          return;
        }
        onClose();
      }}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        // ESC도 부모의 onClose로 넘긴다. 닫을지는 부모가 정한다 (작성 중 확인 등)
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // 바깥(backdrop) 클릭 시 닫기
        if (e.target === e.currentTarget) onClose();
      }}
      aria-label={title}
      className={cn(
        "bg-bg text-text m-0 mt-auto max-h-[85dvh] w-full max-w-none rounded-t-2xl p-0",
        "sm:m-auto sm:max-h-[80dvh] sm:w-[480px] sm:rounded-2xl",
        className,
      )}
    >
      <div className="flex max-h-[inherit] flex-col">
        <header className="border-border flex items-center justify-between border-b px-5 py-3">
          <h2 className="text-base font-bold">{title}</h2>
          <IconButton icon="close" label="닫기" onClick={onClose} className="-mr-2" />
        </header>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <footer className="border-border border-t px-5 py-3">{footer}</footer>}
      </div>
    </dialog>
  );
}
