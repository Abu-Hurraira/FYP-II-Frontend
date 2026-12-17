/** Custom dropdown that looks the same on every browser; used like a normal <select> with <option> children. */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** Reads the <option> children into a list of { value, label, disabled }. */
function collectOptions(children) {
  const options = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child) || child.type !== "option") return;
    options.push({
      value: child.props.value ?? "",
      label: child.props.children,
      disabled: Boolean(child.props.disabled),
    });
  });
  return options;
}

/** Splits the class names into layout classes (for the wrapper) and the rest (for the button). */
function splitClassName(className) {
  const tokens = String(className || "")
    .split(/\s+/)
    .filter(Boolean);
  const layout = [];
  const rest = [];
  for (const token of tokens) {
    if (/^(w-|min-w-|max-w-|flex-|mb-|mt-|mx-|my-|m-|ml-|mr-)/.test(token)) {
      layout.push(token);
    } else {
      rest.push(token);
    }
  }
  return { layout: layout.join(" "), rest: rest.join(" ") };
}

/** The dropdown component: shows the selected option and opens a floating menu of options. */
export default function AppSelect({
  value,
  onChange,
  className = "",
  style,
  disabled = false,
  children,
  id,
  name,
  emptyLabel = "No options available",
  menuMinWidth = 0,
  renderValue,
}) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState(null);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  // The options list, rebuilt when the children change.
  const options = useMemo(() => collectOptions(children), [children]);
  const { layout, rest } = splitClassName(className);
  const current = options.find((opt) => String(opt.value) === String(value ?? ""));

  // Places the floating menu under (or above) the button so it stays on screen.
  const positionMenu = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const gap = 6;
    const maxHeight = 256;
    const spaceBelow = window.innerHeight - rect.bottom - gap;
    const spaceAbove = rect.top - gap;
    const openUp = spaceBelow < 120 && spaceAbove > spaceBelow;
    const available = openUp ? spaceAbove - 8 : spaceBelow - 8;
    const height = Math.max(80, Math.min(maxHeight, available));

    // The menu may be wider than a squeezed trigger (e.g. the top bar on phones).
    const menuWidth = Math.min(Math.max(rect.width, menuMinWidth), window.innerWidth - 16);
    const leftPos = Math.max(8, Math.min(rect.left, window.innerWidth - menuWidth - 8));

    setMenuPos({
      top: openUp ? Math.max(8, rect.top - gap - height) : rect.bottom + gap,
      left: leftPos,
      width: menuWidth,
      maxHeight: height,
    });
  };

  // Positions the menu when it opens.
  useLayoutEffect(() => {
    if (!open) {
      setMenuPos(null);
      return;
    }
    positionMenu();
  }, [open, options.length]);

  // Re-positions the menu when the window is resized or scrolled.
  useEffect(() => {
    if (!open) return undefined;

    // Re-positions the menu.
    const onWin = () => positionMenu();
    window.addEventListener("resize", onWin);
    window.addEventListener("scroll", onWin, true);
    return () => {
      window.removeEventListener("resize", onWin);
      window.removeEventListener("scroll", onWin, true);
    };
  }, [open]);

  // Closes the menu on a click outside or the Escape key.
  useEffect(() => {
    if (!open) return undefined;

    // Closes the menu when the click is outside the dropdown.
    const onPointerDown = (event) => {
      const target = event.target;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    // Closes the menu on Escape.
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Picks an option: calls onChange like a normal select and closes the menu.
  const selectValue = (nextValue) => {
    if (disabled) return;
    onChange?.({ target: { value: String(nextValue), name: name || "" } });
    setOpen(false);
  };

  const menu =
    open && menuPos
      ? createPortal(
          <ul
            ref={menuRef}
            className="app-select__menu app-select__menu--portal"
            role="listbox"
            style={{
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
              maxHeight: menuPos.maxHeight,
            }}
          >
            {options.length === 0 ? (
              <li className="app-select__empty">{emptyLabel}</li>
            ) : (
              options.map((opt) => {
                const selected = String(opt.value) === String(value ?? "");
                return (
                  <li key={String(opt.value)}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      disabled={opt.disabled}
                      title={typeof opt.label === "string" ? opt.label : undefined}
                      className={`app-select__option ${selected ? "is-selected" : ""}`}
                      onClick={() => selectValue(opt.value)}
                    >
                      {opt.label}
                    </button>
                  </li>
                );
              })
            )}
          </ul>,
          document.body
        )
      : null;

  return (
    <div ref={rootRef} className={`app-select relative inline-flex ${layout}`.trim()}>
      <button
        id={id}
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`app-select__trigger ${rest}`.trim()}
        style={style}
        onClick={(event) => {
          event.stopPropagation();
          if (!disabled) setOpen((prev) => !prev);
        }}
      >
        <span className="app-select__value min-w-0 flex-1 truncate text-left">
          {current ? (renderValue ? renderValue(current) : current.label) : "Select"}
        </span>
        <svg
          className={`app-select__chevron h-3.5 w-3.5 shrink-0 transition ${open ? "rotate-180" : ""}`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>
      {menu}
    </div>
  );
}
