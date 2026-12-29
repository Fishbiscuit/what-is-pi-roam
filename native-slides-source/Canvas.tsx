import React, {useLayoutEffect, useRef, useState} from 'react';
import styles from './canvas.module.css';

const WIDTH = 720;
const HEIGHT = 405;
const MIN_BOX = 12;
const MAX_BOX = 5000;

type DrawTool = 'text' | 'rect' | 'ellipse' | 'line';
export type ObjectKind = DrawTool | 'image';
export type SlideObject = {
  id: string;
  kind: ObjectKind;
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  size: number;
  font: string;
  color: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: 'left' | 'center' | 'right';
  valign: 'top' | 'middle' | 'bottom';
  fill: string;
  stroke: string;
  rotation: number;
  role?: 'title' | 'subtitle' | 'body';
  placeholder?: string;
  src?: string;
  spacing?: number;
};
export type SlidePage = {
  id: string;
  layout: string;
  background: string;
  notes: string;
  objects: SlideObject[];
};
type CanvasProps = {
  slide: SlidePage;
  selected?: string | null;
  editing?: boolean | string | null;
  select?: (id: string | null, editing?: boolean) => void;
  change?: (id: string, patch: Partial<SlideObject>, group?: string) => void;
  mode?: 'edit' | 'view' | 'thumbnail' | 'present';
  zoom?: number;
  tool?: 'select' | DrawTool;
  insert?: (kind: DrawTool, x: number, y: number, w?: number, h?: number, rotation?: number) => void;
  refine?: () => void;
  reset?: () => void;
};

const handles = {
  nw: [-1, -1],
  n: [0, -1],
  ne: [1, -1],
  e: [1, 0],
  se: [1, 1],
  s: [0, 1],
  sw: [-1, 1],
  w: [-1, 0],
} as const;
type Handle = keyof typeof handles;
type Point = {x: number; y: number};
type Box = Pick<SlideObject, 'x' | 'y' | 'w' | 'h' | 'rotation'>;
type GestureAction = {kind: 'move' | 'rotate'} | {kind: 'resize'; handle: Handle} | {kind: 'draw'; tool: DrawTool};
type Gesture = {
  action: GestureAction;
  pointer: number;
  start: Point;
  scale: number;
  slideId: string;
  object?: SlideObject;
  capture: HTMLElement;
  moved: boolean;
};
type Preview = {id: string; box: Box} | {id: null; box: Box; tool: DrawTool};

function supportsText(kind: ObjectKind) {
  return kind !== 'image' && kind !== 'line';
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function rotate({x, y}: Point, degrees: number): Point {
  const angle = degrees * Math.PI / 180;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return {x: c * x - s * y, y: s * x + c * y};
}

function fittedSize(width: number, height: number) {
  return Math.max(0, Math.min(width / WIDTH, height / HEIGHT));
}

function boxStyle(box: Box, scale: number): React.CSSProperties {
  return {
    left: box.x * scale,
    top: box.y * scale,
    width: box.w * scale,
    height: box.h * scale,
    transform: box.rotation ? `rotate(${box.rotation}deg)` : undefined,
  };
}

function textboxStyle(object: SlideObject, scale: number): React.CSSProperties {
  const align = object.valign === 'middle' ? 'center' : object.valign === 'bottom' ? 'flex-end' : 'flex-start';
  return {
    justifyContent: align,
    fontFamily: object.font || 'Arial',
    fontSize: (object.size || 18) * scale,
    fontWeight: object.bold ? 700 : 400,
    fontStyle: object.italic ? 'italic' : 'normal',
    textDecoration: object.underline ? 'underline' : undefined,
    textAlign: object.align || 'left',
    color: object.color || '#202124',
    padding: 7.2 * scale,
    ...(object.spacing !== undefined ? {lineHeight: object.spacing} : object.role === 'body' ? {
      lineHeight: ((object.size || 18) * 1.15 + 16) * scale + 'px',
      '--body-text-offset': -8 * scale + 'px',
    } : {}),
  };
}

function resizeBox(box: Box, handle: Handle, delta: Point, constrain: boolean): Box {
  const [horizontal, vertical] = handles[handle];
  const local = rotate(delta, -box.rotation);
  let width = clamp(box.w + local.x * horizontal, Math.min(box.w, MIN_BOX), MAX_BOX);
  let height = clamp(box.h + local.y * vertical, Math.min(box.h, MIN_BOX), MAX_BOX);
  if (constrain) {
    const ratioX = width / box.w;
    const ratioY = height / box.h;
    const preferred = Math.abs(1 - ratioX) > Math.abs(1 - ratioY) ? ratioX : ratioY;
    const minRatio = Math.min(1, Math.max(MIN_BOX / box.w, MIN_BOX / box.h));
    const maxRatio = Math.min(MAX_BOX / box.w, MAX_BOX / box.h);
    const ratio = clamp(preferred, minRatio, maxRatio);
    width = box.w * ratio;
    height = box.h * ratio;
  }
  const offset = rotate({
    x: horizontal * (width - box.w) / 2,
    y: vertical * (height - box.h) / 2,
  }, box.rotation);
  return {
    x: clamp(box.x + (offset.x - (width - box.w) / 2), -MAX_BOX, MAX_BOX),
    y: clamp(box.y + (offset.y - (height - box.h) / 2), -MAX_BOX, MAX_BOX),
    w: width,
    h: height,
    rotation: box.rotation,
  };
}

function drawingBox(tool: DrawTool, start: Point, point: Point, constrain: boolean): Box {
  const delta = {x: point.x - start.x, y: point.y - start.y};
  if (tool === 'line') {
    const width = Math.max(MIN_BOX, Math.hypot(delta.x, delta.y));
    const angle = Math.atan2(delta.y, delta.x) * 180 / Math.PI;
    const rotation = constrain ? Math.round(angle / 45) * 45 : angle;
    const direction = rotate({x: width / 2, y: 0}, rotation);
    return {x: start.x + direction.x - width / 2, y: start.y + direction.y - MIN_BOX / 2, w: width, h: MIN_BOX, rotation};
  }
  const square = constrain && tool !== 'text';
  const common = Math.max(Math.abs(delta.x), Math.abs(delta.y), MIN_BOX);
  const width = square ? common : Math.max(MIN_BOX, Math.abs(delta.x));
  const height = square ? common : Math.max(MIN_BOX, Math.abs(delta.y));
  return {
    x: start.x + (delta.x < 0 ? -width : 0),
    y: start.y + (delta.y < 0 ? -height : 0),
    w: width,
    h: height,
    rotation: 0,
  };
}

function textOffset(inner: HTMLElement | null, x: number, y: number): number | undefined {
  if (!inner) return;
  const document = inner.ownerDocument;
  const caretDocument = document as Document & {
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
    caretPositionFromPoint?: (x: number, y: number) => {offsetNode: Node; offset: number} | null;
  };
  const position = caretDocument.caretPositionFromPoint?.(x, y);
  const point = caretDocument.caretRangeFromPoint?.(x, y);
  const anchor = position?.offsetNode ?? point?.startContainer;
  const offset = position?.offset ?? point?.startOffset;
  if (anchor && offset !== undefined && inner.contains(anchor)) {
    const range = document.createRange();
    range.selectNodeContents(inner);
    range.setEnd(anchor, offset);
    return range.toString().length;
  }
}

function TextEditor({object, caret, changeText, stopEditing}: {
  object: SlideObject;
  caret?: number;
  changeText: (text: string) => void;
  stopEditing: () => void;
}) {
  const editor = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const field = editor.current;
    if (!field) return;
    field.focus({preventScroll: true});
    const offset = caret ?? field.value.length;
    field.setSelectionRange(offset, offset);
  }, []);
  return <div className={styles.editorWrap}>
    <span aria-hidden="true" className={styles.editorMirror}>{object.text + '\u200b'}</span>
    <textarea
      ref={editor}
      aria-label="Edit object text"
      data-object-text=""
      className={styles.textEditor}
      spellCheck={false}
      value={object.text}
      onChange={event => changeText(event.target.value)}
      onPointerDown={event => event.stopPropagation()}
      onDoubleClick={event => event.stopPropagation()}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          stopEditing();
        }
      }}
    />
  </div>;
}

function ObjectView({object, preview, editable, active, editing, scale, caret, beginMove, beginText, changeText, stopEditing}: {
  object: SlideObject;
  preview?: Box;
  editable: boolean;
  active: boolean;
  editing: boolean;
  scale: number;
  caret?: number;
  beginMove: (event: React.PointerEvent<HTMLDivElement>) => void;
  beginText: (event: React.MouseEvent<HTMLDivElement>) => void;
  changeText: (text: string) => void;
  stopEditing: () => void;
}) {
  const placeholder = editable && !object.text ? object.placeholder : undefined;
  const fill = object.fill || 'transparent';
  if (!editable && !object.text && object.kind === 'text' && fill === 'transparent' && object.stroke === 'transparent') return null;
  return <div
    className={styles.object}
    data-object={object.id}
    data-object-kind={object.kind}
    data-selected={active || undefined}
    data-editing={editing || undefined}
    data-placeholder={placeholder && !editing ? 'true' : undefined}
    data-interactive={editable || undefined}
    role={editable ? 'group' : undefined}
    aria-label={editable ? (object.text || object.placeholder || `${object.kind} object`).slice(0, 100) : undefined}
    style={{...boxStyle(preview ?? object, scale), ...textboxStyle(object, scale)}}
    onPointerDown={editable ? beginMove : undefined}
    onDoubleClick={editable ? beginText : undefined}
  >
    {object.kind === 'line'
      ? <span aria-hidden="true" className={styles.line} style={{backgroundColor: object.stroke || object.color}}/>
      : <span aria-hidden="true" className={styles.shape} style={{
        backgroundColor: fill,
        borderColor: object.stroke || 'transparent',
        borderRadius: object.kind === 'ellipse' ? '50%' : undefined,
        borderWidth: Math.max(0.35, scale),
      }}/>}
    {object.kind === 'image'
      ? object.src && <img className={styles.image} src={object.src} alt={object.text || 'Slide image'} draggable={false}/>
      : editing
      ? <TextEditor object={object} caret={caret} changeText={changeText} stopEditing={stopEditing}/>
      : <div data-slide-text="" className={styles.objectText}>{object.text || placeholder}</div>}
  </div>;
}

export default function Canvas({
  slide, selected, editing, select, change, mode = 'edit', zoom = 1, tool = 'select', insert, refine, reset,
}: CanvasProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const activeGesture = useRef<Gesture | undefined>(undefined);
  const caret = useRef<{id: string; offset?: number} | undefined>(undefined);
  const lastTap = useRef<{id: string; x: number; y: number; time: number} | undefined>(undefined);
  const [fit, setFit] = useState(0);
  const [preview, setPreview] = useState<Preview>();
  const editable = mode === 'edit';
  const scale = fit * zoom;
  const selectedObject = editable ? slide.objects.find(object => object.id === selected) : undefined;
  const selectedBox = selectedObject && (preview?.id === selectedObject.id ? preview.box : selectedObject);
  const editingObject = typeof editing === 'string' ? editing : editing ? selected : undefined;

  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const measure = () => {
      const measured = fittedSize(element.clientWidth, element.clientHeight);
      // Dock tabs can hide the canvas without unmounting its editor or resetting its caret.
      if (measured > 0) setFit(measured);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    abortGesture();
    lastTap.current = undefined;
    caret.current = undefined;
  }, [slide.id, editable, tool]);

  function abortGesture() {
    const gesture = activeGesture.current;
    activeGesture.current = undefined;
    if (gesture?.capture.hasPointerCapture(gesture.pointer)) gesture.capture.releasePointerCapture(gesture.pointer);
    setPreview(undefined);
  }

  function selectObject(id: string | null, text = false) {
    if (id !== selected || !!editingObject !== text) select?.(id, text);
  }

  function startGesture(event: React.PointerEvent<HTMLDivElement>, action: GestureAction, object?: SlideObject) {
    if (!editable || !event.isPrimary || event.button !== 0 || activeGesture.current || !scale) return;
    stage.current?.focus({preventScroll: true});
    event.currentTarget.setPointerCapture(event.pointerId);
    activeGesture.current = {
      action, object, pointer: event.pointerId, start: {x: event.clientX, y: event.clientY},
      slideId: slide.id, scale, capture: event.currentTarget, moved: false,
    };
  }

  function showGesture(event: React.PointerEvent<HTMLDivElement>): Preview | undefined {
    const gesture = activeGesture.current;
    if (!gesture || event.pointerId !== gesture.pointer || gesture.slideId !== slide.id) return;
    const dx = event.clientX - gesture.start.x;
    const dy = event.clientY - gesture.start.y;
    if (!gesture.moved && Math.hypot(dx, dy) < 3) return;
    gesture.moved = true;
    const delta = {x: dx / gesture.scale, y: dy / gesture.scale};
    const {action, object} = gesture;
    const bounds = stage.current?.getBoundingClientRect();
    if (!bounds) return;
    if (action.kind === 'draw') {
      const start = {
        x: clamp((gesture.start.x - bounds.left) / gesture.scale, 0, WIDTH),
        y: clamp((gesture.start.y - bounds.top) / gesture.scale, 0, HEIGHT),
      };
      const finish = {x: clamp(start.x + delta.x, 0, WIDTH), y: clamp(start.y + delta.y, 0, HEIGHT)};
      return {id: null, tool: action.tool, box: drawingBox(action.tool, start, finish, event.shiftKey)};
    }
    if (!object) return;
    if (action.kind === 'rotate') {
      const centerX = bounds.left + (object.x + object.w / 2) * gesture.scale;
      const centerY = bounds.top + (object.y + object.h / 2) * gesture.scale;
      const startAngle = Math.atan2(gesture.start.y - centerY, gesture.start.x - centerX);
      const endAngle = Math.atan2(event.clientY - centerY, event.clientX - centerX);
      const angle = object.rotation + (endAngle - startAngle) * 180 / Math.PI;
      const step = event.shiftKey ? 15 : 0.1;
      const rotation = (Math.round(angle / step) * step % 360 + 360) % 360;
      return {id: object.id, box: {x: object.x, y: object.y, w: object.w, h: object.h, rotation}};
    }
    if (action.kind === 'resize') {
      return {id: object.id, box: resizeBox(object, action.handle, delta, event.shiftKey || object.kind === 'image')};
    }
    if (event.shiftKey) {
      if (Math.abs(dx) > Math.abs(dy)) delta.y = 0;
      else delta.x = 0;
    }
    return {id: object.id, box: {
      x: clamp(object.x + delta.x, -MAX_BOX, MAX_BOX),
      y: clamp(object.y + delta.y, -MAX_BOX, MAX_BOX),
      w: object.w, h: object.h, rotation: object.rotation,
    }};
  }

  function beginText(id: string, element: HTMLElement, point: Point) {
    caret.current = {id, offset: textOffset(element.querySelector('[data-slide-text]'), point.x, point.y)};
    selectObject(id, true);
  }

  function finishGesture(event: React.PointerEvent<HTMLDivElement>) {
    const gesture = activeGesture.current;
    if (!gesture || event.pointerId !== gesture.pointer) return;
    const result = showGesture(event);
    abortGesture();
    if (gesture.action.kind === 'draw') {
      const bounds = stage.current?.getBoundingClientRect();
      if (result && result.id === null) {
        const {x, y, w, h, rotation} = result.box;
        insert?.(gesture.action.tool, x, y, w, h, rotation);
      } else if (bounds) {
        const x = clamp((event.clientX - bounds.left) / gesture.scale, 0, WIDTH);
        const y = clamp((event.clientY - bounds.top) / gesture.scale, 0, HEIGHT);
        insert?.(gesture.action.tool, x, y);
      }
      return;
    }
    if (result?.id) {
      lastTap.current = undefined;
      change?.(result.id, result.box);
    } else if (gesture.object && supportsText(gesture.object.kind) && gesture.action.kind === 'move' && event.pointerType === 'touch') {
      const point = {x: event.clientX, y: event.clientY};
      const recent = lastTap.current;
      const time = performance.now();
      if (recent?.id === gesture.object.id && time - recent.time < 450 && Math.hypot(point.x - recent.x, point.y - recent.y) < 24) {
        beginText(gesture.object.id, gesture.capture, point);
        lastTap.current = undefined;
      } else {
        lastTap.current = {...point, id: gesture.object.id, time};
      }
    }
  }

  return <div className={styles.viewport} ref={viewport} data-canvas-mode={mode} data-tool={editable ? tool : undefined}>
    <div
      ref={stage}
      className={styles.slide}
      data-slide-canvas={slide.id}
      aria-label={editable ? 'Slide canvas' : undefined}
      tabIndex={editable ? 0 : undefined}
      style={{width: WIDTH * scale, height: HEIGHT * scale, backgroundColor: slide.background || 'white'}}
      onPointerDown={editable ? event => {
        if (event.button !== 0 || !event.isPrimary) return;
        if (tool !== 'select') startGesture(event, {kind: 'draw', tool});
        else {
          stage.current?.focus({preventScroll: true});
          selectObject(null);
        }
      } : undefined}
      onPointerMove={editable ? event => {
        const frame = showGesture(event);
        if (frame) setPreview(frame);
      } : undefined}
      onPointerUp={editable ? finishGesture : undefined}
      onPointerCancel={editable ? event => {
        if (event.pointerId === activeGesture.current?.pointer) abortGesture();
      } : undefined}
      onLostPointerCapture={editable ? event => {
        if (event.pointerId === activeGesture.current?.pointer) abortGesture();
      } : undefined}
    >
      {!!scale && slide.objects.map(object => {
        const active = selectedObject?.id === object.id;
        const isEditing = editable && editingObject === object.id && supportsText(object.kind);
        return <ObjectView
          key={object.id}
          object={object}
          preview={preview?.id === object.id ? preview.box : undefined}
          scale={scale}
          editable={editable}
          active={active}
          editing={isEditing}
          caret={caret.current?.id === object.id ? caret.current.offset : undefined}
          beginMove={event => {
            if (tool !== 'select') return;
            event.stopPropagation();
            if (isEditing || event.button !== 0 || !event.isPrimary) return;
            selectObject(object.id);
            startGesture(event, {kind: 'move'}, object);
          }}
          beginText={event => {
            if (tool !== 'select' || isEditing || !supportsText(object.kind)) return;
            event.stopPropagation();
            beginText(object.id, event.currentTarget, {x: event.clientX, y: event.clientY});
          }}
          changeText={text => change?.(object.id, {text}, `text:${object.id}`)}
          stopEditing={() => {
            caret.current = undefined;
            selectObject(object.id);
            stage.current?.focus({preventScroll: true});
          }}
        />;
      })}
      {!!scale && selectedObject && selectedBox && tool === 'select' && <div
        className={styles.selection}
        data-selection={selectedObject.id}
        data-text-selection={editingObject === selectedObject.id || undefined}
        style={boxStyle(selectedBox, scale)}
      >
        {(Object.keys(handles) as Handle[]).map(handle => <div
          key={handle}
          className={styles.handle}
          data-handle={handle}
          aria-hidden="true"
          onPointerDown={event => {
            event.stopPropagation();
            selectObject(selectedObject.id);
            startGesture(event, {kind: 'resize', handle}, selectedObject);
          }}
        />)}
        <div
          className={styles.handle}
          data-handle="rotate"
          aria-hidden="true"
          onPointerDown={event => {
            event.stopPropagation();
            selectObject(selectedObject.id);
            startGesture(event, {kind: 'rotate'}, selectedObject);
          }}
        >
          <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.25">
            <path d="M12 7a4.4 4.4 0 1 0-.4 3.2M9 7h3.2V3.8"/>
          </svg>
        </div>
        {!preview && supportsText(selectedObject.kind) && selectedObject.text && (refine || reset) && <div
          className={styles.objectTools}
          data-place-above={(HEIGHT - selectedBox.y - selectedBox.h) * scale < 43 || undefined}
          role="group"
          aria-label="Selected text actions"
          onPointerDown={event => {
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          {refine && <button type="button" onClick={refine} title="Refine selected text" aria-label="Refine selected text">
            <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="m5 15 1-3 7.8-7.8 2.2 2.2L8 14.4 5 15Z M11.8 6.1l2.2 2.2 M6 3v4 M4 5h4"/>
            </svg>
          </button>}
          {reset && <button type="button" onClick={reset} title="Reset object formatting" aria-label="Reset object formatting">
            <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M4 5h12 M10 5v10 M7 15h6 M4 17 16 3"/>
            </svg>
          </button>}
        </div>}
      </div>}
      {!!scale && preview?.id === null && <div
        aria-hidden="true"
        className={preview.tool === 'line' ? styles.draftLine : styles.draft}
        style={{...boxStyle(preview.box, scale), borderRadius: preview.tool === 'ellipse' ? '50%' : undefined}}
      />}
    </div>
  </div>;
}
