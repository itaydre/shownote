import { useState, useRef, useCallback, useEffect } from "react";

const SLIDE_W = 960;
const SLIDE_H = 540;

const uid = () => Math.random().toString(36).slice(2, 9);

const defaultSlide = () => ({
  id: uid(),
  elements: [],
  bg: "#ffffff",
});

const defaultText = (x = 80, y = 80) => ({
  id: uid(),
  type: "text",
  x,
  y,
  w: 320,
  h: 60,
  content: "Double-click to edit",
  fontSize: 24,
  fontWeight: "normal",
  color: "#1a1a1a",
  align: "left",
  notes: "",
});

const defaultBulletList = (x = 80, y = 80) => ({
  id: uid(),
  type: "bulletList",
  x,
  y,
  w: 400,
  h: 200,
  items: ["First item", "Second item", "Third item"],
  fontSize: 20,
  fontWeight: "normal",
  color: "#1a1a1a",
  align: "left",
  notes: "",
});

const defaultImage = (src, x = 80, y = 80, w = 300, h = 200) => ({
  id: uid(),
  type: "image",
  x,
  y,
  w,
  h,
  src,
  notes: "",
});

// ── Minimal Icon Components ──
const Icon = ({ d, size = 18, stroke = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const PlusIcon = () => <Icon d="M12 5v14M5 12h14" />;
const TextIcon = () => <Icon d="M4 7V4h16v3M9 20h6M12 4v16" />;
const ImageIcon = () => <Icon d="M3 3h18v18H3zM3 15l5-5 4 4 3-3 5 5" />;
const TrashIcon = () => <Icon d="M3 6h18M8 6V4h8v2M5 6v14h14V6M10 10v6M14 10v6" />;
const PlayIcon = () => <Icon d="M5 3l14 9-14 9z" />;
const ChevLeft = () => <Icon d="M15 18l-6-6 6-6" />;
const ChevRight = () => <Icon d="M9 6l6 6-6 6" />;
const AlignL = () => <Icon d="M4 6h16M4 10h10M4 14h16M4 18h8" size={16} />;
const AlignC = () => <Icon d="M4 6h16M7 10h10M4 14h16M8 18h8" size={16} />;
const AlignR = () => <Icon d="M4 6h16M10 10h10M4 14h16M12 18h8" size={16} />;
const BoldIcon = () => <Icon d="M6 4h8a4 4 0 014 4 4 4 0 01-4 4H6zM6 12h9a4 4 0 014 4 4 4 0 01-4 4H6z" size={16} />;
const CopyIcon = () => <Icon d="M8 4H4v16h12v-4M8 4v16h12V8l-4-4H8zM16 4v4h4" size={16} />;
const XIcon = () => <Icon d="M18 6L6 18M6 6l12 12" />;
const SaveIcon = () => <Icon d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2zM17 21v-8H7v8M7 3v5h8" size={16} />;
const FolderIcon = () => <Icon d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z" size={16} />;
const ListIcon = () => (
  <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="4" cy="6" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="4" cy="12" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="4" cy="18" r="1.5" fill="currentColor" stroke="none" />
    <path d="M9 6h12M9 12h12M9 18h12" />
  </svg>
);

// ── Snap guides ──
function calcSnaps(el, elements, slideW, slideH) {
  const cx = el.x + el.w / 2;
  const cy = el.y + el.h / 2;
  const threshold = 6;
  const guides = [];

  // Center of slide
  if (Math.abs(cx - slideW / 2) < threshold) guides.push({ axis: "v", pos: slideW / 2 });
  if (Math.abs(cy - slideH / 2) < threshold) guides.push({ axis: "h", pos: slideH / 2 });

  return guides;
}

// ── Canvas Element ──
function CanvasElement({ el, selected, scale, onSelect, onUpdate, onDragStart }) {
  const [editing, setEditing] = useState(false);
  const textRef = useRef(null);

  const handleMouseDown = (e) => {
    e.stopPropagation();
    onSelect(el.id);
    if (!editing) onDragStart(e, el.id);
  };

  const handleClick = (e) => {
    e.stopPropagation();
  };

  const handleDoubleClick = (e) => {
    e.stopPropagation();
    if (el.type === "text") {
      setEditing(true);
      setTimeout(() => textRef.current?.focus(), 0);
    }
  };

  const handleBlur = () => {
    setEditing(false);
    const text = textRef.current?.innerText || "";
    onUpdate(el.id, { content: text });
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      textRef.current?.blur();
    }
    e.stopPropagation();
  };

  const style = {
    position: "absolute",
    left: el.x * scale,
    top: el.y * scale,
    width: el.w * scale,
    height: (el.type === "text" || el.type === "bulletList") ? "auto" : el.h * scale,
    minHeight: (el.type === "text" || el.type === "bulletList") ? 24 * scale : undefined,
    cursor: editing ? "text" : "move",
    outline: selected ? "2px solid #2563eb" : "1px solid transparent",
    outlineOffset: 2,
    borderRadius: 2,
    zIndex: selected ? 10 : 1,
    boxSizing: "border-box",
    transition: "outline 0.1s",
    userSelect: editing ? "text" : "none",
  };

  if (el.type === "image") {
    return (
      <div style={style} onMouseDown={handleMouseDown} onClick={handleClick}>
        <img
          src={el.src}
          alt=""
          draggable={false}
          style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 2, display: "block", pointerEvents: "none" }}
        />
        {el.notes && selected && (
          <div style={{ position: "absolute", top: -8, right: -8, width: 16, height: 16, borderRadius: "50%", background: "#f59e0b", border: "2px solid #fff", zIndex: 20 }} />
        )}
        {selected && <ResizeHandle el={el} scale={scale} onUpdate={onUpdate} />}
      </div>
    );
  }

  if (el.type === "bulletList") {
    return (
      <div style={style} onMouseDown={handleMouseDown} onClick={handleClick} onDoubleClick={handleDoubleClick}>
        {editing ? (
          <textarea
            ref={textRef}
            defaultValue={el.items.join("\n")}
            onBlur={(e) => {
              setEditing(false);
              const items = e.target.value.split("\n").filter((l) => l.trim() !== "");
              onUpdate(el.id, { items: items.length ? items : ["Item"] });
            }}
            onKeyDown={(e) => { if (e.key === "Escape") textRef.current?.blur(); e.stopPropagation(); }}
            style={{
              width: "100%",
              height: "100%",
              minHeight: 60 * scale,
              fontSize: el.fontSize * scale,
              fontWeight: el.fontWeight,
              color: el.color,
              fontFamily: "'DM Sans', 'Helvetica Neue', sans-serif",
              lineHeight: 1.7,
              padding: 4 * scale,
              border: "none",
              outline: "none",
              resize: "none",
              background: "transparent",
            }}
          />
        ) : (
          <ul style={{
            fontSize: el.fontSize * scale,
            fontWeight: el.fontWeight,
            color: el.color,
            fontFamily: "'DM Sans', 'Helvetica Neue', sans-serif",
            lineHeight: 1.7,
            padding: `${4 * scale}px ${4 * scale}px ${4 * scale}px ${24 * scale}px`,
            margin: 0,
            listStyleType: "disc",
          }}>
            {el.items.map((item, i) => (
              <li key={i} style={{ marginBottom: 2 * scale }}>{item}</li>
            ))}
          </ul>
        )}
        {el.notes && selected && (
          <div style={{ position: "absolute", top: -8, right: -8, width: 16, height: 16, borderRadius: "50%", background: "#f59e0b", border: "2px solid #fff", zIndex: 20 }} />
        )}
        {selected && <ResizeHandle el={el} scale={scale} onUpdate={onUpdate} />}
      </div>
    );
  }

  return (
    <div style={style} onMouseDown={handleMouseDown} onClick={handleClick} onDoubleClick={handleDoubleClick}>
      <div
        ref={textRef}
        contentEditable={editing}
        suppressContentEditableWarning
        onBlur={handleBlur}
        onKeyDown={editing ? handleKeyDown : undefined}
        style={{
          fontSize: el.fontSize * scale,
          fontWeight: el.fontWeight,
          color: el.color,
          textAlign: el.align,
          outline: "none",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          lineHeight: 1.4,
          fontFamily: "'DM Sans', 'Helvetica Neue', sans-serif",
          padding: 4 * scale,
          minHeight: 24 * scale,
        }}
      >
        {el.content}
      </div>
      {el.notes && selected && (
        <div style={{ position: "absolute", top: -8, right: -8, width: 16, height: 16, borderRadius: "50%", background: "#f59e0b", border: "2px solid #fff", zIndex: 20 }} />
      )}
      {selected && <ResizeHandle el={el} scale={scale} onUpdate={onUpdate} />}
    </div>
  );
}

function ResizeHandle({ el, scale, onUpdate }) {
  const handleMouseDown = (e) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const startW = el.w;
    const startH = el.h;

    const onMove = (e2) => {
      const dx = (e2.clientX - startX) / scale;
      const dy = (e2.clientY - startY) / scale;
      onUpdate(el.id, { w: Math.max(40, startW + dx), h: Math.max(30, startH + dy) });
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  return (
    <div
      onMouseDown={handleMouseDown}
      style={{
        position: "absolute",
        right: -5,
        bottom: -5,
        width: 10,
        height: 10,
        background: "#2563eb",
        border: "2px solid #fff",
        borderRadius: 2,
        cursor: "nwse-resize",
        zIndex: 30,
      }}
    />
  );
}

// ── Slide Thumbnail ──
function SlideThumbnail({ slide, index, active, onClick }) {
  const thumbScale = 140 / SLIDE_W;
  return (
    <button
      onClick={onClick}
      style={{
        width: 140,
        height: 140 * (SLIDE_H / SLIDE_W),
        background: slide.bg,
        border: active ? "2px solid #2563eb" : "2px solid #d4d4d4",
        borderRadius: 4,
        cursor: "pointer",
        position: "relative",
        overflow: "hidden",
        flexShrink: 0,
        padding: 0,
        display: "block",
      }}
    >
      <div style={{ transform: `scale(${thumbScale})`, transformOrigin: "0 0", width: SLIDE_W, height: SLIDE_H, pointerEvents: "none" }}>
        {slide.elements.map((el) => (
          <div
            key={el.id}
            style={{
              position: "absolute",
              left: el.x,
              top: el.y,
              width: el.w,
              height: (el.type === "text" || el.type === "bulletList") ? "auto" : el.h,
            }}
          >
            {el.type === "image" ? (
              <img src={el.src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : el.type === "bulletList" ? (
              <ul style={{ fontSize: el.fontSize, fontWeight: el.fontWeight, color: el.color, fontFamily: "'DM Sans', sans-serif", lineHeight: 1.7, paddingLeft: 24, margin: 0, listStyleType: "disc" }}>
                {el.items.map((item, i) => <li key={i}>{item}</li>)}
              </ul>
            ) : (
              <div style={{ fontSize: el.fontSize, fontWeight: el.fontWeight, color: el.color, textAlign: el.align, fontFamily: "'DM Sans', sans-serif", lineHeight: 1.4, whiteSpace: "pre-wrap" }}>
                {el.content}
              </div>
            )}
          </div>
        ))}
      </div>
      <span style={{ position: "absolute", bottom: 3, left: 6, fontSize: 10, color: "#888", fontFamily: "monospace" }}>
        {index + 1}
      </span>
    </button>
  );
}

// ── Presenter Mode ──
function PresenterMode({ slides, startIndex, onExit }) {
  const [idx, setIdx] = useState(startIndex);
  const [selectedEl, setSelectedEl] = useState(null);
  const slide = slides[idx];

  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") onExit();
      if (e.key === "ArrowRight" || e.key === " ") setIdx((i) => Math.min(i + 1, slides.length - 1));
      if (e.key === "ArrowLeft") setIdx((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [slides.length, onExit]);

  useEffect(() => { setSelectedEl(null); }, [idx]);

  const activeNotes = selectedEl
    ? slide.elements.find((e) => e.id === selectedEl)?.notes
    : null;

  const slideScale = Math.min(
    (window.innerWidth * 0.72) / SLIDE_W,
    (window.innerHeight - 80) / SLIDE_H
  );

  return (
    <div style={{ position: "fixed", inset: 0, background: "#111", zIndex: 1000, display: "flex", flexDirection: "column", fontFamily: "'DM Sans', sans-serif" }}>
      {/* Top bar */}
      <div style={{ height: 48, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", borderBottom: "1px solid #333" }}>
        <span style={{ color: "#888", fontSize: 13, fontFamily: "monospace" }}>
          {idx + 1} / {slides.length}
        </span>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setIdx((i) => Math.max(i - 1, 0))} style={presBtn} disabled={idx === 0}><ChevLeft /></button>
          <button onClick={() => setIdx((i) => Math.min(i + 1, slides.length - 1))} style={presBtn} disabled={idx === slides.length - 1}><ChevRight /></button>
          <button onClick={onExit} style={{ ...presBtn, marginLeft: 12 }}><XIcon /></button>
        </div>
      </div>

      {/* Main area */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Slide */}
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div
            style={{
              width: SLIDE_W * slideScale,
              height: SLIDE_H * slideScale,
              background: slide.bg,
              position: "relative",
              borderRadius: 4,
              boxShadow: "0 4px 40px rgba(0,0,0,0.5)",
            }}
            onClick={() => setSelectedEl(null)}
          >
            {slide.elements.map((el) => (
              <div
                key={el.id}
                onClick={(e) => { e.stopPropagation(); setSelectedEl(el.id); }}
                style={{
                  position: "absolute",
                  left: el.x * slideScale,
                  top: el.y * slideScale,
                  width: el.w * slideScale,
                  height: (el.type === "text" || el.type === "bulletList") ? "auto" : el.h * slideScale,
                  cursor: el.notes ? "pointer" : "default",
                  outline: selectedEl === el.id ? "2px solid #f59e0b" : "none",
                  outlineOffset: 3,
                  borderRadius: 2,
                }}
              >
                {el.type === "image" ? (
                  <img src={el.src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 2, display: "block", pointerEvents: "none" }} />
                ) : el.type === "bulletList" ? (
                  <ul style={{
                    fontSize: el.fontSize * slideScale,
                    fontWeight: el.fontWeight,
                    color: el.color,
                    fontFamily: "'DM Sans', sans-serif",
                    lineHeight: 1.7,
                    paddingLeft: 24 * slideScale,
                    padding: `${4 * slideScale}px ${4 * slideScale}px ${4 * slideScale}px ${24 * slideScale}px`,
                    margin: 0,
                    listStyleType: "disc",
                    pointerEvents: "none",
                  }}>
                    {el.items.map((item, i) => <li key={i}>{item}</li>)}
                  </ul>
                ) : (
                  <div style={{
                    fontSize: el.fontSize * slideScale,
                    fontWeight: el.fontWeight,
                    color: el.color,
                    textAlign: el.align,
                    fontFamily: "'DM Sans', sans-serif",
                    lineHeight: 1.4,
                    whiteSpace: "pre-wrap",
                    padding: 4 * slideScale,
                    pointerEvents: "none",
                  }}>
                    {el.content}
                  </div>
                )}
                {el.notes && (
                  <div style={{
                    position: "absolute", top: -6, right: -6,
                    width: 12, height: 12, borderRadius: "50%",
                    background: "#f59e0b", border: "2px solid #222",
                  }} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Notes sidebar */}
        <div style={{
          width: 320,
          borderLeft: "1px solid #333",
          background: "#1a1a1a",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #333" }}>
            <span style={{ color: "#888", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 600 }}>
              Reference Notes
            </span>
          </div>
          <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
            {activeNotes ? (
              <div style={{ color: "#e5e5e5", fontSize: 14, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
                {activeNotes}
              </div>
            ) : (
              <div style={{ color: "#555", fontSize: 13, lineHeight: 1.6 }}>
                {selectedEl ? "No notes for this element." : "Click an element to see its reference notes."}
                <div style={{ marginTop: 16, color: "#444", fontSize: 11 }}>
                  Elements with notes have a yellow dot indicator.
                </div>
              </div>
            )}
          </div>

          {/* All notes for slide */}
          <div style={{ borderTop: "1px solid #333", padding: 16, maxHeight: 200, overflow: "auto" }}>
            <span style={{ color: "#666", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em" }}>
              All notes this slide
            </span>
            {slide.elements.filter(e => e.notes).map((el, i) => (
              <div
                key={el.id}
                onClick={() => setSelectedEl(el.id)}
                style={{
                  marginTop: 8, padding: "6px 8px", background: selectedEl === el.id ? "#2a2a2a" : "transparent",
                  borderRadius: 4, cursor: "pointer", fontSize: 12, color: "#aaa", lineHeight: 1.4,
                  borderLeft: "2px solid #f59e0b",
                  paddingLeft: 10,
                }}
              >
                <span style={{ color: "#f59e0b", fontSize: 10, fontWeight: 600 }}>
                  {el.type === "text" ? el.content.slice(0, 30) : "Image"}
                </span>
                <div style={{ marginTop: 2, color: "#777" }}>{el.notes.slice(0, 80)}…</div>
              </div>
            ))}
            {slide.elements.filter(e => e.notes).length === 0 && (
              <div style={{ marginTop: 8, fontSize: 11, color: "#444" }}>No notes on this slide.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const presBtn = {
  background: "transparent",
  border: "1px solid #444",
  color: "#ccc",
  borderRadius: 4,
  padding: "4px 8px",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
};

// ── Autosave & Project I/O ──
const AUTOSAVE_KEY = "slide-editor-autosave";

function loadAutosave() {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (Array.isArray(data) && data.length > 0) return data;
    }
  } catch {}
  return null;
}

function saveToLocalStorage(slides) {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(slides));
  } catch {}
}

function downloadProject(slides) {
  const blob = new Blob([JSON.stringify(slides, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `slides-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Main App ──
export default function SlideEditor() {
  const [slides, setSlides] = useState(() => loadAutosave() || [defaultSlide()]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [selectedEl, setSelectedEl] = useState(null);
  const [presenting, setPresenting] = useState(false);
  const [saveFlash, setSaveFlash] = useState(false);
  const canvasRef = useRef(null);
  const [canvasSize, setCanvasSize] = useState({ w: 0, h: 0 });
  const [snapGuides, setSnapGuides] = useState([]);
  const fileInputRef = useRef(null);
  const projectInputRef = useRef(null);

  const slide = slides[activeSlide];
  const scale = canvasSize.w / SLIDE_W;
  const selectedElement = slide?.elements.find((e) => e.id === selectedEl);

  // Measure canvas area
  const canvasContainerRef = useRef(null);
  useEffect(() => {
    const measure = () => {
      if (canvasContainerRef.current) {
        const rect = canvasContainerRef.current.getBoundingClientRect();
        const s = Math.min(rect.width / SLIDE_W, rect.height / SLIDE_H);
        setCanvasSize({ w: SLIDE_W * s, h: SLIDE_H * s });
      }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Autosave on every change
  useEffect(() => {
    saveToLocalStorage(slides);
  }, [slides]);

  const handleLoadProject = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (Array.isArray(data) && data.length > 0) {
          setSlides(data);
          setActiveSlide(0);
          setSelectedEl(null);
        }
      } catch {}
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleSaveProject = () => {
    downloadProject(slides);
    setSaveFlash(true);
    setTimeout(() => setSaveFlash(false), 1500);
  };

  const updateSlide = useCallback((fn) => {
    setSlides((prev) => prev.map((s, i) => (i === activeSlide ? fn(s) : s)));
  }, [activeSlide]);

  const updateElement = useCallback((id, updates) => {
    updateSlide((s) => ({
      ...s,
      elements: s.elements.map((e) => (e.id === id ? { ...e, ...updates } : e)),
    }));
  }, [updateSlide]);

  const addText = () => {
    const el = defaultText(60 + Math.random() * 200, 60 + Math.random() * 200);
    updateSlide((s) => ({ ...s, elements: [...s.elements, el] }));
    setSelectedEl(el.id);
  };

  const addBulletList = () => {
    const el = defaultBulletList(60 + Math.random() * 200, 60 + Math.random() * 200);
    updateSlide((s) => ({ ...s, elements: [...s.elements, el] }));
    setSelectedEl(el.id);
  };

  const addImage = () => fileInputRef.current?.click();

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 400;
        const ratio = img.height / img.width;
        const w = Math.min(img.width, maxW);
        const h = w * ratio;
        const el = defaultImage(ev.target.result, 80, 80, w, h);
        updateSlide((s) => ({ ...s, elements: [...s.elements, el] }));
        setSelectedEl(el.id);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const deleteSelected = () => {
    if (!selectedEl) return;
    updateSlide((s) => ({ ...s, elements: s.elements.filter((e) => e.id !== selectedEl) }));
    setSelectedEl(null);
  };

  const duplicateSelected = () => {
    if (!selectedElement) return;
    const dup = { ...selectedElement, id: uid(), x: selectedElement.x + 20, y: selectedElement.y + 20 };
    updateSlide((s) => ({ ...s, elements: [...s.elements, dup] }));
    setSelectedEl(dup.id);
  };

  const addSlide = () => {
    const ns = defaultSlide();
    setSlides((prev) => [...prev, ns]);
    setActiveSlide(slides.length);
    setSelectedEl(null);
  };

  const deleteSlide = () => {
    if (slides.length <= 1) return;
    setSlides((prev) => prev.filter((_, i) => i !== activeSlide));
    setActiveSlide(Math.max(0, activeSlide - 1));
    setSelectedEl(null);
  };

  // Drag logic
  const handleDragStart = (e, id) => {
    const el = slide.elements.find((e2) => e2.id === id);
    if (!el) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = el.x;
    const origY = el.y;

    const onMove = (e2) => {
      const dx = (e2.clientX - startX) / scale;
      const dy = (e2.clientY - startY) / scale;
      const newX = origX + dx;
      const newY = origY + dy;
      updateElement(id, { x: newX, y: newY });

      const updated = { ...el, x: newX, y: newY };
      setSnapGuides(calcSnaps(updated, slide.elements, SLIDE_W, SLIDE_H));
    };
    const onUp = () => {
      setSnapGuides([]);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  // Drag-and-drop images onto canvas
  const [dragOver, setDragOver] = useState(false);

  const handleCanvasDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  };

  const handleCanvasDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleCanvasDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);

    const files = [...(e.dataTransfer?.files || [])];
    const imageFile = files.find((f) => f.type.startsWith("image/"));
    if (!imageFile) return;

    const canvasRect = canvasRef.current?.getBoundingClientRect();
    const dropX = canvasRect ? (e.clientX - canvasRect.left) / scale : 80;
    const dropY = canvasRect ? (e.clientY - canvasRect.top) / scale : 80;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 400;
        const ratio = img.height / img.width;
        const w = Math.min(img.width, maxW);
        const h = w * ratio;
        const el = defaultImage(ev.target.result, dropX - w / 2, dropY - h / 2, w, h);
        updateSlide((s) => ({ ...s, elements: [...s.elements, el] }));
        setSelectedEl(el.id);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(imageFile);
  };

  // Undo / Redo history
  const historyRef = useRef([JSON.stringify([defaultSlide()])]);
  const historyIndexRef = useRef(0);
  const skipHistoryRef = useRef(false);

  useEffect(() => {
    if (skipHistoryRef.current) { skipHistoryRef.current = false; return; }
    const json = JSON.stringify(slides);
    const hist = historyRef.current;
    if (json === hist[historyIndexRef.current]) return;
    // Truncate any future states
    historyRef.current = hist.slice(0, historyIndexRef.current + 1);
    historyRef.current.push(json);
    // Keep max 50 states
    if (historyRef.current.length > 50) historyRef.current.shift();
    historyIndexRef.current = historyRef.current.length - 1;
  }, [slides]);

  const undo = () => {
    if (historyIndexRef.current <= 0) return;
    historyIndexRef.current--;
    skipHistoryRef.current = true;
    setSlides(JSON.parse(historyRef.current[historyIndexRef.current]));
  };

  const redo = () => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current++;
    skipHistoryRef.current = true;
    setSlides(JSON.parse(historyRef.current[historyIndexRef.current]));
  };

  // Select all elements on current slide
  const selectAll = () => {
    // Single-select: just select first element if nothing selected
    if (slide.elements.length > 0 && !selectedEl) {
      setSelectedEl(slide.elements[0].id);
    }
  };

  // Shortcuts help panel
  const [showShortcuts, setShowShortcuts] = useState(false);

  // Keyboard shortcuts (Figma conventions)
  useEffect(() => {
    const handler = (e) => {
      if (presenting) return;
      const inInput = e.target.contentEditable === "true" || e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA";
      const mod = e.metaKey || e.ctrlKey;
      const shift = e.shiftKey;

      // Mod shortcuts work even in inputs
      if (mod && !shift && e.key === "z") { e.preventDefault(); undo(); return; }
      if (mod && shift && e.key === "z") { e.preventDefault(); redo(); return; }
      if (mod && e.key === "s") { e.preventDefault(); handleSaveProject(); return; }
      if (mod && e.key === "o") { e.preventDefault(); projectInputRef.current?.click(); return; }

      if (inInput) return;

      // Tools (single key, Figma-style)
      if (!mod && !shift) {
        switch (e.key.toLowerCase()) {
          case "t": addText(); return;
          case "l": addBulletList(); return;
          case "escape": setSelectedEl(null); return;
        }
      }

      // Selection actions
      if (e.key === "Delete" || e.key === "Backspace") { deleteSelected(); return; }
      if (mod && e.key === "d") { e.preventDefault(); duplicateSelected(); return; }
      if (mod && e.key === "b" && selectedElement?.type === "text") {
        e.preventDefault();
        updateElement(selectedEl, { fontWeight: selectedElement.fontWeight === "bold" ? "normal" : "bold" });
        return;
      }

      // Navigate slides
      if (!mod && e.key === "PageDown") { e.preventDefault(); setActiveSlide((i) => Math.min(i + 1, slides.length - 1)); setSelectedEl(null); return; }
      if (!mod && e.key === "PageUp") { e.preventDefault(); setActiveSlide((i) => Math.max(i - 1, 0)); setSelectedEl(null); return; }

      // Nudge selected element with arrow keys
      if (selectedEl && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        const step = shift ? 10 : 1;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        updateElement(selectedEl, {
          x: (selectedElement?.x || 0) + dx,
          y: (selectedElement?.y || 0) + dy,
        });
        return;
      }

      // Show shortcuts panel
      if (e.key === "?" || (shift && e.key === "/")) { setShowShortcuts((v) => !v); return; }

      // Present
      if (e.key === "." && mod) { e.preventDefault(); setPresenting(true); return; }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [selectedEl, selectedElement, presenting, slides.length]);

  if (presenting) {
    return <PresenterMode slides={slides} startIndex={activeSlide} onExit={() => setPresenting(false)} />;
  }

  const toolbarBtn = (onClick, children, title, active = false) => (
    <button
      onClick={onClick}
      title={title}
      style={{
        background: active ? "#e8e8e8" : "transparent",
        border: "none",
        borderRadius: 4,
        padding: "6px 8px",
        cursor: "pointer",
        color: "#444",
        display: "flex",
        alignItems: "center",
        gap: 4,
        fontSize: 12,
        fontFamily: "'DM Sans', sans-serif",
        transition: "background 0.15s",
      }}
      onMouseEnter={(e) => !active && (e.target.style.background = "#f0f0f0")}
      onMouseLeave={(e) => !active && (e.target.style.background = "transparent")}
    >
      {children}
    </button>
  );

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: "#fafafa", fontFamily: "'DM Sans', 'Helvetica Neue', sans-serif", overflow: "hidden" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
      <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleImageUpload} />
      <input ref={projectInputRef} type="file" accept=".json" hidden onChange={handleLoadProject} />

      {/* ── Top Toolbar ── */}
      <div style={{ height: 48, borderBottom: "1px solid #e5e5e5", display: "flex", alignItems: "center", padding: "0 16px", gap: 2, background: "#fff", flexShrink: 0 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: "#222", marginRight: 16, letterSpacing: "-0.01em" }}>Slides</span>
        <div style={{ width: 1, height: 20, background: "#e5e5e5", margin: "0 8px" }} />
        {toolbarBtn(addText, <><TextIcon /> <span>Text</span></>, "Add text (T)")}
        {toolbarBtn(addImage, <><ImageIcon /> <span>Image</span></>, "Add image (drag & drop)")}
        {toolbarBtn(addBulletList, <><ListIcon /> <span>Bullets</span></>, "Add bullet list (L)")}
        <div style={{ width: 1, height: 20, background: "#e5e5e5", margin: "0 4px" }} />

        {(selectedElement?.type === "text" || selectedElement?.type === "bulletList") && (
          <>
            {toolbarBtn(() => updateElement(selectedEl, { fontWeight: selectedElement.fontWeight === "bold" ? "normal" : "bold" }), <BoldIcon />, "Bold (⌘B)", selectedElement.fontWeight === "bold")}
            {toolbarBtn(() => updateElement(selectedEl, { align: "left" }), <AlignL />, "Align left", selectedElement.align === "left")}
            {toolbarBtn(() => updateElement(selectedEl, { align: "center" }), <AlignC />, "Align center", selectedElement.align === "center")}
            {toolbarBtn(() => updateElement(selectedEl, { align: "right" }), <AlignR />, "Align right", selectedElement.align === "right")}
            <select
              value={selectedElement.fontSize}
              onChange={(e) => updateElement(selectedEl, { fontSize: Number(e.target.value) })}
              style={{ marginLeft: 4, border: "1px solid #ddd", borderRadius: 4, padding: "3px 6px", fontSize: 12, fontFamily: "'DM Sans', sans-serif", background: "#fff", color: "#333" }}
            >
              {[14, 18, 24, 32, 48, 64, 80].map((s) => (
                <option key={s} value={s}>{s}px</option>
              ))}
            </select>
            <input
              type="color"
              value={selectedElement.color}
              onChange={(e) => updateElement(selectedEl, { color: e.target.value })}
              style={{ marginLeft: 4, width: 28, height: 28, border: "1px solid #ddd", borderRadius: 4, padding: 1, cursor: "pointer" }}
            />
            <div style={{ width: 1, height: 20, background: "#e5e5e5", margin: "0 4px" }} />
          </>
        )}

        {selectedEl && (
          <>
            {toolbarBtn(duplicateSelected, <CopyIcon />, "Duplicate (⌘D)")}
            {toolbarBtn(deleteSelected, <TrashIcon />, "Delete (⌫)")}
          </>
        )}

        <div style={{ flex: 1 }} />
        {saveFlash && <span style={{ fontSize: 11, color: "#16a34a", fontWeight: 500, marginRight: 8, transition: "opacity 0.3s" }}>Saved ✓</span>}
        <span style={{ fontSize: 10, color: "#bbb", marginRight: 8 }}>autosave on</span>
        {toolbarBtn(handleSaveProject, <><SaveIcon /> <span>Save</span></>, "Save project (⌘S)")}
        {toolbarBtn(() => projectInputRef.current?.click(), <><FolderIcon /> <span>Open</span></>, "Open project (⌘O)")}
        <div style={{ width: 1, height: 20, background: "#e5e5e5", margin: "0 4px" }} />
        {toolbarBtn(() => setPresenting(true), <><PlayIcon /> <span>Present</span></>, "Present (⌘.)")}
      </div>

      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* ── Slide Strip ── */}
        <div style={{ width: 172, borderRight: "1px solid #e5e5e5", background: "#f5f5f5", padding: 16, display: "flex", flexDirection: "column", gap: 10, overflow: "auto" }}>
          {slides.map((s, i) => (
            <SlideThumbnail key={s.id} slide={s} index={i} active={i === activeSlide} onClick={() => { setActiveSlide(i); setSelectedEl(null); }} />
          ))}
          <button
            onClick={addSlide}
            style={{
              width: 140, height: 36, border: "2px dashed #ccc", borderRadius: 4,
              background: "transparent", cursor: "pointer", color: "#999", fontSize: 12,
              display: "flex", alignItems: "center", justifyContent: "center", gap: 4,
              fontFamily: "'DM Sans', sans-serif", flexShrink: 0,
            }}
          >
            <PlusIcon /> Add slide
          </button>
          {slides.length > 1 && (
            <button
              onClick={deleteSlide}
              style={{
                width: 140, height: 28, border: "none", borderRadius: 4,
                background: "transparent", cursor: "pointer", color: "#bbb", fontSize: 11,
                fontFamily: "'DM Sans', sans-serif",
              }}
            >
              Remove slide {activeSlide + 1}
            </button>
          )}
        </div>

        {/* ── Canvas ── */}
        <div
          ref={canvasContainerRef}
          onDragOver={handleCanvasDragOver}
          onDragLeave={handleCanvasDragLeave}
          onDrop={handleCanvasDrop}
          style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 32, background: dragOver ? "#e0e7ff" : "#efefef", overflow: "hidden", transition: "background 0.2s", position: "relative" }}
        >
          {dragOver && (
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none", zIndex: 100 }}>
              <span style={{ fontSize: 16, color: "#2563eb", fontWeight: 600, background: "#fff", padding: "8px 20px", borderRadius: 8, boxShadow: "0 2px 12px rgba(0,0,0,0.1)" }}>
                Drop image here
              </span>
            </div>
          )}
          <div
            ref={canvasRef}
            style={{
              width: canvasSize.w,
              height: canvasSize.h,
              background: slide.bg,
              position: "relative",
              borderRadius: 4,
              boxShadow: "0 2px 20px rgba(0,0,0,0.08)",
              overflow: "hidden",
            }}
            onClick={() => setSelectedEl(null)}
          >
            {/* Snap guides */}
            {snapGuides.map((g, i) => (
              <div
                key={i}
                style={{
                  position: "absolute",
                  ...(g.axis === "v"
                    ? { left: g.pos * scale, top: 0, width: 1, height: "100%", borderLeft: "1px dashed #2563eb44" }
                    : { top: g.pos * scale, left: 0, height: 1, width: "100%", borderTop: "1px dashed #2563eb44" }),
                  pointerEvents: "none",
                  zIndex: 50,
                }}
              />
            ))}

            {slide.elements.map((el) => (
              <CanvasElement
                key={el.id}
                el={el}
                selected={selectedEl === el.id}
                scale={scale}
                onSelect={setSelectedEl}
                onUpdate={updateElement}
                onDragStart={handleDragStart}
              />
            ))}
          </div>
        </div>

        {/* ── Notes Sidebar ── */}
        <div style={{ width: 280, borderLeft: "1px solid #e5e5e5", background: "#fff", display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ padding: "14px 18px", borderBottom: "1px solid #e5e5e5" }}>
            <span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "#999", fontWeight: 600 }}>
              Reference Notes
            </span>
          </div>

          {selectedElement ? (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
              <div style={{ padding: "12px 18px", borderBottom: "1px solid #f0f0f0" }}>
                <span style={{ fontSize: 11, color: "#aaa" }}>
                  {selectedElement.type === "text" ? "Text" : selectedElement.type === "bulletList" ? "Bullet List" : "Image"} — {selectedElement.type === "text" ? selectedElement.content.slice(0, 40) : selectedElement.type === "bulletList" ? selectedElement.items[0] : "uploaded"}
                </span>
              </div>
              <textarea
                value={selectedElement.notes}
                onChange={(e) => updateElement(selectedEl, { notes: e.target.value })}
                placeholder="Add reference notes for this element…&#10;&#10;These will appear in presenter mode when you click this element."
                style={{
                  flex: 1,
                  border: "none",
                  outline: "none",
                  resize: "none",
                  padding: "14px 18px",
                  fontSize: 13,
                  lineHeight: 1.7,
                  color: "#333",
                  fontFamily: "'DM Sans', sans-serif",
                  background: "transparent",
                }}
              />
            </div>
          ) : (
            <div style={{ flex: 1, padding: 18 }}>
              <p style={{ color: "#bbb", fontSize: 13, lineHeight: 1.6, margin: 0 }}>
                Select an element to add reference notes.
              </p>
              <p style={{ color: "#ccc", fontSize: 12, lineHeight: 1.5, marginTop: 12 }}>
                Notes are shown in presenter mode when you click the element. Elements with notes display a yellow dot.
              </p>

              {/* Slide-level notes overview */}
              {slide.elements.filter(e => e.notes).length > 0 && (
                <div style={{ marginTop: 24 }}>
                  <span style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em", color: "#bbb", fontWeight: 600 }}>
                    Elements with notes
                  </span>
                  {slide.elements.filter(e => e.notes).map((el) => (
                    <div
                      key={el.id}
                      onClick={() => setSelectedEl(el.id)}
                      style={{
                        marginTop: 8,
                        padding: "8px 10px",
                        background: "#fafafa",
                        borderRadius: 4,
                        cursor: "pointer",
                        borderLeft: "3px solid #f59e0b",
                        fontSize: 12,
                        color: "#666",
                        lineHeight: 1.4,
                      }}
                    >
                      <div style={{ fontWeight: 500, color: "#444", marginBottom: 2 }}>
                        {el.type === "text" ? el.content.slice(0, 35) : "Image"}
                      </div>
                      {el.notes.slice(0, 60)}…
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Shortcuts Panel (?) ── */}
      {showShortcuts && (
        <div
          onClick={() => setShowShortcuts(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center" }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: "#fff", borderRadius: 12, padding: "28px 36px", width: 480, maxHeight: "80vh", overflow: "auto", boxShadow: "0 8px 40px rgba(0,0,0,0.15)", fontFamily: "'DM Sans', sans-serif" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <span style={{ fontSize: 16, fontWeight: 700, color: "#111" }}>Keyboard Shortcuts</span>
              <button onClick={() => setShowShortcuts(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#999", padding: 4 }}><XIcon /></button>
            </div>
            {[
              ["Tools", [
                ["T", "Text tool"],
                ["L", "Bullet list"],
                ["Drag & drop", "Add image"],
              ]],
              ["Edit", [
                ["⌘ Z", "Undo"],
                ["⌘ ⇧ Z", "Redo"],
                ["⌘ D", "Duplicate"],
                ["⌘ B", "Bold"],
                ["⌫", "Delete element"],
                ["Esc", "Deselect"],
              ]],
              ["Move & Resize", [
                ["Arrow keys", "Nudge 1px"],
                ["⇧ + Arrows", "Nudge 10px"],
                ["Drag corner", "Resize"],
              ]],
              ["Navigation", [
                ["Page Down", "Next slide"],
                ["Page Up", "Previous slide"],
              ]],
              ["File", [
                ["⌘ S", "Save project"],
                ["⌘ O", "Open project"],
                ["⌘ .", "Present"],
                ["?", "Shortcuts"],
              ]],
            ].map(([section, keys]) => (
              <div key={section} style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", color: "#999", marginBottom: 8 }}>{section}</div>
                {keys.map(([key, desc]) => (
                  <div key={key + desc} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 0" }}>
                    <span style={{ fontSize: 13, color: "#444" }}>{desc}</span>
                    <kbd style={{
                      fontSize: 11, fontFamily: "'SF Mono', 'Menlo', monospace", background: "#f5f5f5",
                      border: "1px solid #e0e0e0", borderRadius: 4, padding: "2px 8px", color: "#555",
                      minWidth: 28, textAlign: "center", whiteSpace: "nowrap",
                    }}>{key}</kbd>
                  </div>
                ))}
              </div>
            ))}
            <div style={{ fontSize: 11, color: "#bbb", marginTop: 8, textAlign: "center" }}>Press ? to toggle this panel</div>
          </div>
        </div>
      )}
    </div>
  );
}
