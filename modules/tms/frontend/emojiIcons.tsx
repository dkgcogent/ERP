// Presentation-only: replaces emoji used as UI icons inside TMS (section titles, buttons, labels, cards)
// with consistent Lucide outline icons — without editing the 40+ legacy screens.
//
// How it stays safe for React: we never add or remove DOM nodes React owns. A leading emoji is trimmed from the
// text node's value (React keeps the same node), and the parent element gets data-ticon="<name>". CSS then draws
// the icon with ::before + mask-image. If React re-renders the text, the observer trims it again.
import type { ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import {
  House, Users, Folder, Banknote, Building2, FileText, Truck, ClipboardList, MapPin, Wallet, CreditCard,
  Calendar, Hash, Link, Save, Pencil, Trash2, RefreshCw, Search, Paperclip, Upload, Download, User, LogOut,
  TriangleAlert, CircleCheck, CircleX, Wrench, Package, Landmark, Phone, Mail, IdCard, Car, Clock, TrendingUp,
  Receipt, Settings, Eye, Plus, Camera, Image, Route, Fuel, Lock, Info, Target, Pin, ChartColumn, UserRound,
  Briefcase, Bell, Filter, X, Printer, FileSpreadsheet, ListChecks, Shield, Gauge, Navigation,
} from 'lucide-react';

type Icon = ComponentType<{ size?: number; strokeWidth?: number; color?: string }>;

const MAP: Record<string, Icon> = {
  '🏠': House, '🏡': House, '👥': Users, '📁': Folder, '📂': Folder, '💵': Banknote, '💲': Banknote,
  '🏢': Building2, '🏬': Building2, '📝': FileText, '📄': FileText, '📃': FileText, '🚛': Truck, '🚚': Truck,
  '🚐': Truck, '📋': ClipboardList, '🗒': ClipboardList, '📍': MapPin, '🗺': MapPin, '💰': Wallet, '💳': CreditCard,
  '📅': Calendar, '📆': Calendar, '🗓': Calendar, '🔢': Hash, '🔗': Link, '💾': Save, '✏': Pencil, '🖊': Pencil,
  '✍': Pencil, '🗑': Trash2, '🔄': RefreshCw, '🔃': RefreshCw, '🔁': RefreshCw, '🔍': Search, '🔎': Search,
  '📎': Paperclip, '📤': Upload, '⬆': Upload, '📥': Download, '⬇': Download, '👤': User, '🧑': User,
  '🚪': LogOut, '⚠': TriangleAlert, '✅': CircleCheck, '✔': CircleCheck, '❌': CircleX, '🔧': Wrench,
  '🛠': Wrench, '📦': Package, '🏦': Landmark, '📞': Phone, '📱': Phone, '☎': Phone, '📧': Mail, '✉': Mail,
  '🆔': IdCard, '🪪': IdCard, '🚗': Car, '🚙': Car, '⏰': Clock, '🕐': Clock, '⏱': Clock, '⌚': Clock,
  '📈': TrendingUp, '📊': ChartColumn, '📉': ChartColumn, '🧾': Receipt, '⚙': Settings, '👁': Eye, '👀': Eye,
  '➕': Plus, '📷': Camera, '📸': Camera, '🖼': Image, '🛣': Route, '⛽': Fuel, '🔒': Lock, '🔐': Lock,
  'ℹ': Info, '💡': Info, '🎯': Target, '📌': Pin, '👨‍💼': UserRound, '👩‍💼': UserRound, '👷': UserRound,
  '💼': Briefcase, '🔔': Bell, '🔽': Filter, '🗙': X, '✖': X, '🖨': Printer, '📑': FileSpreadsheet,
  '☑': ListChecks, '🛡': Shield, '⛳': Gauge, '🧭': Navigation, '🏷': Hash,
};

// Leading emoji (with optional variation selector / ZWJ sequences) + following spaces.
const LEAD = /^\s*((?:\p{Extended_Pictographic}|[ℹ↔-↪])(?:️|‍(?:\p{Extended_Pictographic})️?)*)\s*/u;
const normalize = (e: string) => e.replace(/️/g, '');

const urlCache = new Map<string, string>();
function maskUrl(key: string, Comp: Icon): string {
  let u = urlCache.get(key);
  if (!u) {
    // Render with the app's own React into a detached node, then read the finished <svg> markup.
    const host = document.createElement('div');
    const root = createRoot(host);
    flushSync(() => root.render(<Comp size={24} strokeWidth={2} color="#000" />));
    let svg = host.innerHTML;
    root.unmount();
    if (!svg.includes('xmlns=')) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    u = `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
    urlCache.set(key, u);
  }
  return u;
}

// Only text in these UI places is touched — never table cells / user data / inputs.
const TARGET = 'h1,h2,h3,h4,h5,h6,label,button,legend,th,a,.nav-icon,.card-icon,.section-title,.form-section-title,'
  + '.upload-label,.file-upload-label,.btn,.user-name,.tab,.tab-button,.modal-title,.page-title,.card-title,.form-button-icon,.form-input-icon,.edit-notice-icon';

function process(textNode: Text) {
  const v = textNode.nodeValue;
  if (!v || !LEAD.test(v)) return;
  const el = textNode.parentElement;
  if (!el || !el.closest('.mod-tms') || el.closest('td, input, textarea, select, [contenteditable], .recent-item, [data-keep-emoji]')) return;
  if (!el.matches(TARGET) && !el.closest(TARGET)) return;
  // Only the first text in the element (a leading icon), not emoji in the middle of a sentence.
  const first = Array.from(el.childNodes).find((n) => n.nodeType === Node.TEXT_NODE ? !!n.nodeValue?.trim() : true);
  if (first !== textNode) return;

  const m = v.match(LEAD)!;
  const key = normalize(m[1]);
  const Comp = MAP[key] ?? MAP[[...key][0]];
  const rest = v.slice(m[0].length);
  if (!Comp && !rest.trim()) return; // unknown emoji alone: leave it rather than leave an empty button
  textNode.nodeValue = rest;
  if (Comp) {
    el.dataset.ticon = '1';
    el.style.setProperty('--ticon', maskUrl(key, Comp));
    if (!rest.trim()) el.dataset.ticonOnly = '1';
  }
}

function scan(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) return process(root as Text);
  if (!(root instanceof Element)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) process(n as Text);
}

if (typeof window !== 'undefined' && !(window as unknown as { __tmsIcons?: boolean }).__tmsIcons) {
  (window as unknown as { __tmsIcons?: boolean }).__tmsIcons = true;
  const obs = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'characterData') process(m.target as Text);
      else m.addedNodes.forEach(scan);
    }
  });
  const start = () => {
    scan(document.body);
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.body) start();
  else window.addEventListener('DOMContentLoaded', start);
}

export {};
