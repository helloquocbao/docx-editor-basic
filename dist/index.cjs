"use client";
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
// \0rolldown/runtime.js
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
	if (from && typeof from === "object" || typeof from === "function") {
		for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) {
			desc = __getOwnPropDesc(from, key);
			__defProp(to, key, {
				get: desc && desc.get && !desc.configurable ? desc.get : () => from[key],
				enumerable: !desc || desc.enumerable
			});
		}
	}
	return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
	value: mod,
	enumerable: true
}) : target, mod));
let dompurify = require("dompurify");
let _tiptap_core = require("@tiptap/core");
let _tiptap_extension_file_handler = require("@tiptap/extension-file-handler");
let _tiptap_extension_image = require("@tiptap/extension-image");
let _tiptap_extension_list = require("@tiptap/extension-list");
let _tiptap_extension_subscript = require("@tiptap/extension-subscript");
let _tiptap_extension_superscript = require("@tiptap/extension-superscript");
let _tiptap_extension_table = require("@tiptap/extension-table");
let _tiptap_extension_text_align = require("@tiptap/extension-text-align");
let _tiptap_extension_text_style = require("@tiptap/extension-text-style");
let _tiptap_extensions = require("@tiptap/extensions");
let _tiptap_starter_kit = require("@tiptap/starter-kit");
let _tiptap_pm_state = require("@tiptap/pm/state");
let _tiptap_pm_view = require("@tiptap/pm/view");
let react = require("react");
let lucide = require("lucide");
let react_jsx_runtime = require("react/jsx-runtime");
dompurify = __toESM(dompurify, 1);
// src/images.js
var IMAGE_TYPES = [
	"image/png",
	"image/jpeg",
	"image/gif",
	"image/webp"
];
var toDataUrl = (file) => new Promise((resolve, reject) => {
	const reader = new FileReader();
	reader.onload = () => resolve(reader.result);
	reader.onerror = () => reject(/* @__PURE__ */ new Error("Không đọc được ảnh"));
	reader.readAsDataURL(file);
});
async function toImageUrl(file, { uploadImage, maxImageSize } = {}) {
	if (!IMAGE_TYPES.includes(file.type)) throw new Error("Chỉ nhận ảnh PNG, JPG, GIF hoặc WebP");
	if (maxImageSize && file.size > maxImageSize * 1024 * 1024) throw new Error(`Ảnh vượt quá ${maxImageSize} MB`);
	if (!uploadImage) return toDataUrl(file);
	const url = await uploadImage(file);
	if (typeof url !== "string" || !url) throw new Error("uploadImage phải trả về URL của ảnh");
	return url;
}
// src/limit.js
var countCharacters = (doc) => doc.textBetween(0, doc.content.size).length;
var CharacterLimit = _tiptap_core.Extension.create({
	name: "characterLimit",
	addOptions: () => ({
		getLimit: () => void 0,
		onReached: () => {}
	}),
	addProseMirrorPlugins() {
		const { getLimit, onReached } = this.options;
		return [new _tiptap_pm_state.Plugin({ filterTransaction(tr, state) {
			const limit = getLimit();
			if (!tr.docChanged || limit == null || tr.getMeta("ignoreLimit") || tr.getMeta("history$")) return true;
			const size = countCharacters(tr.doc);
			if (size <= limit || size <= countCharacters(state.doc)) return true;
			onReached(limit);
			if (!tr.getMeta("paste")) return false;
			const end = tr.selection.$head.pos;
			tr.deleteRange(Math.max(0, end - (size - limit)), end);
			return countCharacters(tr.doc) <= limit;
		} })];
	}
});
// src/search.js
var searchKey = new _tiptap_pm_state.PluginKey("search");
function findMatches(doc, term) {
	const matches = [];
	const needle = term.toLowerCase();
	if (!needle) return matches;
	doc.descendants((node, pos) => {
		if (!node.isTextblock) return;
		const text = node.textBetween(0, node.content.size, void 0, "￼").toLowerCase();
		for (let i = text.indexOf(needle); i !== -1; i = text.indexOf(needle, i + needle.length)) matches.push({
			from: pos + 1 + i,
			to: pos + 1 + i + needle.length
		});
		return false;
	});
	return matches;
}
var Search$1 = _tiptap_core.Extension.create({
	name: "search",
	addProseMirrorPlugins() {
		return [new _tiptap_pm_state.Plugin({
			key: searchKey,
			state: {
				init: () => ({
					term: "",
					index: 0,
					matches: []
				}),
				apply(tr, old, _prev, state) {
					const meta = tr.getMeta(searchKey);
					if (!meta && !tr.docChanged) return old;
					const term = meta?.term ?? old.term;
					const matches = findMatches(state.doc, term);
					return {
						term,
						index: Math.min(meta?.index ?? old.index, Math.max(0, matches.length - 1)),
						matches
					};
				}
			},
			props: { decorations(state) {
				const { matches, index } = searchKey.getState(state);
				return _tiptap_pm_view.DecorationSet.create(state.doc, matches.map((m, i) => _tiptap_pm_view.Decoration.inline(m.from, m.to, { class: i === index ? "match current" : "match" })));
			} }
		})];
	},
	addCommands() {
		const go = (tr, state, index) => {
			const { matches } = searchKey.getState(state);
			if (!matches.length) return false;
			const i = (index + matches.length) % matches.length;
			tr.setMeta(searchKey, { index: i }).setSelection(_tiptap_pm_state.TextSelection.create(tr.doc, matches[i].from, matches[i].to)).scrollIntoView();
			return true;
		};
		return {
			setSearch: (term) => ({ tr }) => {
				tr.setMeta(searchKey, {
					term,
					index: 0
				});
				return true;
			},
			searchStep: (delta) => ({ tr, state }) => go(tr, state, searchKey.getState(state).index + delta),
			replaceCurrent: (text) => ({ tr, state }) => {
				const { matches, index } = searchKey.getState(state);
				if (!matches.length) return false;
				tr.insertText(text, matches[index].from, matches[index].to);
				return true;
			},
			replaceAll: (text) => ({ tr, state }) => {
				const { matches } = searchKey.getState(state);
				for (const m of [...matches].reverse()) tr.insertText(text, m.from, m.to);
				return matches.length > 0;
			}
		};
	}
});
// src/extensions.js
var BLOCKS = ["paragraph", "heading"];
var INDENT_CM = 1.27;
var ParagraphFormat = _tiptap_core.Extension.create({
	name: "paragraphFormat",
	priority: 50,
	addGlobalAttributes() {
		return [{
			types: BLOCKS,
			attributes: {
				indent: {
					default: 0,
					parseHTML: (el) => Math.min(8, Math.max(0, Number(el.dataset.indent) || 0)),
					renderHTML: ({ indent }) => indent ? {
						"data-indent": indent,
						style: `margin-left: ${(indent * INDENT_CM).toFixed(2)}cm`
					} : {}
				},
				lineHeight: {
					default: null,
					parseHTML: (el) => el.style.lineHeight || null,
					renderHTML: ({ lineHeight }) => lineHeight ? { style: `line-height: ${lineHeight}` } : {}
				}
			}
		}];
	},
	addCommands() {
		return {
			changeIndent: (delta) => ({ state, tr, dispatch, commands }) => {
				for (const item of ["listItem", "taskItem"]) if (this.editor.isActive(item)) return delta > 0 ? commands.sinkListItem(item) : commands.liftListItem(item);
				let changed = false;
				state.doc.nodesBetween(state.selection.from, state.selection.to, (node, pos) => {
					if (!BLOCKS.includes(node.type.name)) return;
					const indent = Math.min(8, Math.max(0, node.attrs.indent + delta));
					if (indent === node.attrs.indent) return;
					changed = true;
					if (dispatch) tr.setNodeAttribute(pos, "indent", indent);
				});
				return changed;
			},
			setLineHeight: (lineHeight) => ({ chain }) => chain().updateAttributes("paragraph", { lineHeight }).updateAttributes("heading", { lineHeight }).run()
		};
	},
	addKeyboardShortcuts() {
		return {
			Tab: () => {
				this.editor.commands.changeIndent(1);
				return true;
			},
			"Shift-Tab": () => {
				this.editor.commands.changeIndent(-1);
				return true;
			}
		};
	}
});
var PageBreak = _tiptap_core.Node.create({
	name: "pageBreak",
	group: "block",
	atom: true,
	parseHTML: () => [{ tag: "div.page-break" }],
	renderHTML: () => ["div", { class: "page-break" }],
	addCommands() {
		return { insertPageBreak: () => ({ commands }) => commands.insertContent([{ type: this.name }, { type: "paragraph" }]) };
	},
	addKeyboardShortcuts() {
		return { "Mod-Enter": () => this.editor.commands.insertPageBreak() };
	}
});
var ResizableImage = _tiptap_extension_image.Image.extend({ addNodeView() {
	const create = this.parent?.();
	return create && ((props) => {
		const view = create(props);
		const update = view.update.bind(view);
		view.update = (node, ...rest) => {
			if (!update(node, ...rest)) return false;
			view.element.style.width = node.attrs.width ? `${node.attrs.width}px` : "";
			return true;
		};
		return view;
	});
} });
var withBackground = (cell) => cell.extend({ addAttributes() {
	return {
		...this.parent?.(),
		background: {
			default: null,
			parseHTML: (el) => el.style.backgroundColor || null,
			renderHTML: ({ background }) => background ? { style: `background-color: ${background}` } : {}
		}
	};
} });
var createExtensions = ({ insertImages, placeholder, allowBase64, getLimit, onLimitReached }) => [
	_tiptap_starter_kit.StarterKit.configure({ link: {
		openOnClick: false,
		defaultProtocol: "https"
	} }),
	_tiptap_extension_text_style.TextStyleKit.configure({ lineHeight: false }),
	_tiptap_extension_text_align.TextAlign.configure({ types: BLOCKS }),
	_tiptap_extension_subscript.Subscript,
	_tiptap_extension_superscript.Superscript,
	_tiptap_extension_list.TaskList,
	_tiptap_extension_list.TaskItem.configure({ nested: true }),
	ResizableImage.configure({
		inline: true,
		allowBase64,
		resize: {
			enabled: true,
			directions: ["bottom-right", "bottom-left"],
			minWidth: 40,
			minHeight: 20,
			alwaysPreserveAspectRatio: true
		}
	}),
	_tiptap_extension_table.TableKit.configure({
		table: { resizable: true },
		tableCell: false,
		tableHeader: false
	}),
	withBackground(_tiptap_extension_table.TableCell),
	withBackground(_tiptap_extension_table.TableHeader),
	_tiptap_extensions.Placeholder.configure({ placeholder }),
	_tiptap_extension_file_handler.FileHandler.configure({
		allowedMimeTypes: IMAGE_TYPES,
		onDrop: (_editor, files, pos) => insertImages(files, pos),
		onPaste: (_editor, files) => insertImages(files)
	}),
	CharacterLimit.configure({
		getLimit,
		onReached: onLimitReached
	}),
	ParagraphFormat,
	PageBreak,
	Search$1
];
// src/import-word.js
var ALIGN = {
	center: "center",
	right: "right",
	end: "right",
	both: "justify",
	distribute: "justify"
};
var HIGHLIGHT = {
	yellow: "#ffff00",
	green: "#00ff00",
	cyan: "#00ffff",
	magenta: "#ff00ff",
	blue: "#0000ff",
	red: "#ff0000",
	darkBlue: "#000080",
	darkCyan: "#008080",
	darkGreen: "#008000",
	darkMagenta: "#800080",
	darkRed: "#800000",
	darkYellow: "#808000",
	darkGray: "#808080",
	lightGray: "#c0c0c0",
	black: "#000000"
};
var BASE_STYLES = [
	"u => u",
	"strike => s",
	"br[type='page'] => hr.page-break",
	"p[style-name='Title'] => h1:fresh",
	"p[style-name='Subtitle'] => h2:fresh",
	...Object.keys(HIGHLIGHT).map((c) => `highlight[color='${c}'] => span.hl-${c}`)
];
function formatCollector(mammoth) {
	const styles = /* @__PURE__ */ new Map();
	const rules = /* @__PURE__ */ new Map();
	function register(kind, target, css) {
		const key = JSON.stringify([
			kind,
			target,
			css
		]);
		if (!rules.has(key)) {
			const name = `fmt${rules.size}`;
			styles.set(name, css);
			rules.set(key, {
				name,
				rule: `${kind}[style-name='${name}'] => ${target}.${name}${kind === "p" ? ":fresh" : ""}`
			});
		}
		return rules.get(key).name;
	}
	const paragraph = mammoth.transforms.paragraph((p) => {
		if (p.numbering) return p;
		const css = {};
		if (ALIGN[p.alignment]) css.textAlign = ALIGN[p.alignment];
		const cm = Number(p.indent?.start) / 567;
		const indent = Math.min(8, Math.round(cm / INDENT_CM));
		if (indent > 0) css.indent = indent;
		if (!Object.keys(css).length) return p;
		const level = /^heading ([1-6])$/i.exec(p.styleName || "")?.[1] || {
			title: 1,
			subtitle: 2
		}[p.styleName?.toLowerCase()];
		return {
			...p,
			styleId: null,
			styleName: register("p", level ? `h${level}` : "p", css)
		};
	});
	const run = mammoth.transforms.run((r) => {
		const css = {};
		const font = r.font?.replace(/[^\p{L}\p{N} _-]/gu, "").trim();
		if (font) css.fontFamily = `"${font}"`;
		if (r.fontSize) css.fontSize = `${r.fontSize}pt`;
		return Object.keys(css).length ? {
			...r,
			styleId: null,
			styleName: register("r", "span", css)
		} : r;
	});
	return {
		styles,
		transform: (doc) => run(paragraph(doc)),
		styleMap: () => [...[...rules.values()].map((r) => r.rule), ...BASE_STYLES]
	};
}
async function importWord(file, options = {}) {
	const module = await import("mammoth/mammoth.browser.js");
	const mammoth = module.default ?? module;
	const arrayBuffer = await file.arrayBuffer();
	const formats = formatCollector(mammoth);
	const urls = [];
	let skipped = 0;
	await mammoth.convertToHtml({ arrayBuffer }, {
		transformDocument: formats.transform,
		convertImage: mammoth.images.imgElement(async () => ({ src: "" }))
	});
	const { value } = await mammoth.convertToHtml({ arrayBuffer }, {
		transformDocument: formats.transform,
		styleMap: formats.styleMap(),
		convertImage: mammoth.images.imgElement(async (image) => {
			try {
				const buffer = await image.readAsArrayBuffer();
				const url = await toImageUrl(new File([buffer], "word-image", { type: image.contentType }), options);
				return { src: `word-image-${urls.push(url) - 1}` };
			} catch (e) {
				console.warn("Bỏ qua ảnh trong file Word:", image.contentType, e);
				skipped++;
				return { src: "" };
			}
		})
	});
	const root = dompurify.default.sanitize(value, { RETURN_DOM: true });
	root.querySelectorAll("img:not([src]), img[src=\"\"]").forEach((img) => img.remove());
	urls.forEach((url, i) => {
		root.querySelectorAll(`img[src="word-image-${i}"]`).forEach((img) => img.setAttribute("src", url));
	});
	root.querySelectorAll("hr.page-break").forEach((hr) => {
		for (const side of [hr.previousElementSibling, hr.nextElementSibling]) if (side?.tagName === "P" && !side.hasChildNodes()) side.remove();
		const div = document.createElement("div");
		div.className = "page-break";
		hr.replaceWith(div);
	});
	for (const [name, { indent, ...css }] of formats.styles) root.querySelectorAll(`.${name}`).forEach((el) => {
		Object.assign(el.style, css);
		if (indent) el.dataset.indent = indent;
	});
	for (const [name, color] of Object.entries(HIGHLIGHT)) root.querySelectorAll(`.hl-${name}`).forEach((el) => {
		el.style.backgroundColor = color;
	});
	return {
		html: root.innerHTML,
		images: urls.length,
		skipped
	};
}
// src/dom.js
var h = (tag, props = {}, ...children) => {
	const { aria = {}, ...rest } = props;
	const el = Object.assign(document.createElement(tag), rest);
	for (const [k, v] of Object.entries(aria)) el.setAttribute(`aria-${k}`, v);
	el.append(...children);
	return el;
};
// src/content.css?inline
var content_default = "/* Nội dung tài liệu: dùng cho cả editor lẫn bản in.\n   Khai báo đủ để CSS reset của app (Tailwind, Bootstrap...) không làm mất kiểu. */\n.rwe-content { font: 13pt/1.4 'Times New Roman', serif; color: #000; overflow-wrap: anywhere; }\n.rwe-content, .rwe-content * { box-sizing: border-box; }\n.rwe-content :is(h1, h2, h3, h4) { font-weight: 700; }\n.rwe-content strong { font-weight: 700; }\n.rwe-content ul { list-style: disc; }\n.rwe-content ul ul { list-style: circle; }\n.rwe-content ol { list-style: decimal; }\n.rwe-content a { text-decoration: underline; }\n.rwe-content p { margin: 0 0 6pt; }\n.rwe-content :is(h1, h2, h3, h4) { line-height: 1.3; margin: 12pt 0 6pt; }\n.rwe-content h1 { font-size: 20pt; } .rwe-content h2 { font-size: 16pt; } .rwe-content h3 { font-size: 14pt; } .rwe-content h4 { font-size: 13pt; }\n.rwe-content > :first-child { margin-top: 0; }\n.rwe-content :is(ul, ol) { margin: 0 0 6pt; padding-left: 1.27cm; }\n.rwe-content li p { margin: 0; }\n.rwe-content ul[data-type=taskList] { list-style: none; padding-left: 4px; }\n.rwe-content ul[data-type=taskList] li { display: flex; gap: 8px; }\n.rwe-content ul[data-type=taskList] li > div { flex: 1; }\n.rwe-content blockquote { margin: 6pt 0 6pt 1cm; padding-left: 12px; border-left: 2px solid #aeb7c3; }\n.rwe-content a { color: #1155cc; }\n.rwe-content hr { border: 0; border-top: 1px solid #000; margin: 10pt 0; }\n.rwe-content pre { background: #f3f5f8; padding: 10px; white-space: pre-wrap; font-size: 11pt; }\n.rwe-content p.is-editor-empty:first-child::before { content: attr(data-placeholder); float: left; height: 0; color: #7b8594; pointer-events: none; }\n.rwe-content .match { background: #ffe58a; }\n.rwe-content .match.current { background: #ffa94d; }\n\n.rwe-content img { max-width: 100%; height: auto !important; }\n.rwe-content [data-resize-container] { max-width: 100%; vertical-align: bottom; }\n.rwe-content [data-resize-wrapper] { max-width: 100%; }\n.rwe-content [data-resize-wrapper] img { display: block; }\n.rwe-content [data-resize-handle] { width: 12px; height: 12px; background: #1f5fbf; border: 2px solid #fff; opacity: 0; }\n.rwe-content [data-resize-handle=bottom-right] { cursor: nwse-resize; }\n.rwe-content [data-resize-handle=bottom-left] { cursor: nesw-resize; }\n.rwe-content [data-resize-container]:hover [data-resize-handle], .rwe-content .ProseMirror-selectednode [data-resize-handle] { opacity: 1; }\n.rwe-content .ProseMirror-selectednode img { outline: 2px solid #1f5fbf; }\n\n.rwe-content .page-break { margin: 14px -20mm; height: 22px; background: #e6e9ed; box-shadow: inset 0 2px 3px rgb(20 30 50 / .15); }\n.rwe-content .page-break.ProseMirror-selectednode { background: #dce8fa; }\n.rwe-content .tableWrapper { overflow-x: auto; margin: 6pt 0; }\n.rwe-content table { border-collapse: collapse; width: 100%; table-layout: fixed; }\n.rwe-content :is(td, th) { border: 1px solid #000; padding: 4px 7px; vertical-align: top; text-align: left; position: relative; }\n.rwe-content th { background: #f1f4f8; }\n.rwe-content :is(td, th) p { margin: 0; }\n.rwe-content .selectedCell::after { content: ''; position: absolute; inset: 0; background: rgb(31 95 191 / .2); pointer-events: none; }\n.rwe-content .column-resize-handle { position: absolute; top: 0; right: -2px; bottom: 0; width: 4px; background: #1f5fbf; pointer-events: none; }\n.rwe-content.resize-cursor { cursor: col-resize; }\n\n";
// src/print.js
function printDocument(html) {
	const frame = document.createElement("iframe");
	frame.style.cssText = "position:fixed;width:0;height:0;border:0;visibility:hidden";
	frame.srcdoc = `<!doctype html><meta charset="utf-8"><title></title><style>${content_default}
@page { size: A4; margin: 20mm }
body { margin: 0 }
.rwe-content { print-color-adjust: exact; -webkit-print-color-adjust: exact }
.rwe-content .page-break { height: 0; margin: 0; break-after: page; box-shadow: none }
</style><div class="rwe-content">${html}</div>`;
	frame.onload = () => {
		frame.contentDocument.title = document.title;
		frame.contentWindow.onafterprint = () => setTimeout(() => frame.remove());
		frame.contentWindow.focus();
		frame.contentWindow.print();
	};
	document.body.append(frame);
}
// src/toolbar.js
var FONTS = [
	"Times New Roman",
	"Arial",
	"Calibri",
	"Cambria",
	"Georgia",
	"Segoe UI",
	"Tahoma",
	"Verdana",
	"Courier New"
];
var SIZES = [
	8,
	9,
	10,
	11,
	12,
	13,
	14,
	16,
	18,
	20,
	24,
	28,
	36,
	48
];
var COLORS = [
	"#000000",
	"#434343",
	"#666666",
	"#999999",
	"#cccccc",
	"#ffffff",
	"#c00000",
	"#e06c00",
	"#bf9000",
	"#38761d",
	"#1155cc",
	"#741b7c",
	"#f4b6b6",
	"#f9cb9c",
	"#ffe599",
	"#b6d7a8",
	"#a9c8f5",
	"#d5b5e0"
];
function createToolbar(editor, { root, bar, context, searchPanel, scroller, pickImage, options, signal }) {
	const updates = [];
	const run = (fn) => fn(editor.chain().focus()).run();
	const cleanFont = (f) => (f || "").split(",")[0].replace(/["']/g, "").trim();
	let popover = null;
	function closePopover() {
		popover?.el.remove();
		popover?.anchor.setAttribute("aria-expanded", "false");
		popover = null;
	}
	function togglePopover(anchor, build) {
		const same = popover?.anchor === anchor;
		closePopover();
		if (same) return;
		const el = h("div", { className: "popover" });
		popover = {
			el,
			anchor
		};
		el.append(...build());
		root.append(el);
		const r = anchor.getBoundingClientRect();
		const box = root.getBoundingClientRect();
		el.style.top = `${r.bottom - box.top + 4}px`;
		el.style.left = `${Math.max(8, Math.min(r.left - box.left, box.width - el.offsetWidth - 8))}px`;
		anchor.setAttribute("aria-expanded", "true");
		el.querySelector("input")?.focus();
	}
	document.addEventListener("mousedown", (e) => {
		if (popover && !popover.el.contains(e.target) && !popover.anchor.contains(e.target)) closePopover();
	}, { signal });
	root.addEventListener("keydown", (e) => {
		if (e.key === "Escape" && popover) {
			e.stopPropagation();
			closePopover();
			editor.commands.focus();
		}
	});
	function button(img, title, onclick, { active, enabled, menu } = {}) {
		const el = h("button", {
			type: "button",
			className: "tool",
			title,
			aria: { label: title }
		}, (0, lucide.createElement)(img));
		if (menu) el.setAttribute("aria-expanded", "false");
		el.onmousedown = (e) => e.preventDefault();
		el.onclick = () => onclick(el);
		if (active) updates.push(() => el.setAttribute("aria-pressed", active()));
		if (enabled) updates.push(() => {
			el.disabled = !enabled();
		});
		return el;
	}
	const mark = (img, title, name, cmd) => button(img, title, () => run((c) => c[cmd]()), { active: () => editor.isActive(name) });
	function select(title, options, read, apply, className = "") {
		const el = h("select", {
			title,
			className,
			aria: { label: title }
		});
		const add = (value, label) => el.append(h("option", {
			value,
			textContent: label
		}));
		options.forEach(([v, l]) => add(v, l));
		el.onchange = () => apply(el.value);
		updates.push(() => {
			const value = read();
			if (![...el.options].some((o) => o.value === value)) add(value, value.replace(/pt$/, ""));
			el.value = value;
		});
		return el;
	}
	function colorButton(img, title, read, apply) {
		const el = button(img, title, () => togglePopover(el, () => {
			const pick = (value) => {
				closePopover();
				apply(value);
			};
			const custom = h("input", {
				type: "color",
				value: "#1155cc"
			});
			custom.onchange = () => pick(custom.value);
			return [h("div", { className: "swatches" }, ...COLORS.map((c) => {
				const s = h("button", {
					type: "button",
					title: c,
					aria: { label: `Màu ${c}` },
					onclick: () => pick(c)
				});
				s.style.setProperty("background", c, "important");
				return s;
			})), h("div", { className: "line" }, h("button", {
				type: "button",
				textContent: "Bỏ màu",
				onclick: () => pick(null)
			}), h("label", {}, "Màu khác ", custom))];
		}), { menu: true });
		const strip = h("span", { className: "strip" });
		el.append(strip);
		updates.push(() => {
			strip.style.background = read() || "transparent";
		});
		return el;
	}
	const tool = (name, el) => {
		el.dataset.tool = name;
		return el;
	};
	const group = (...items) => h("div", { className: "group" }, ...items);
	const attr = (name) => editor.getAttributes("textStyle")[name];
	const tableButton = button(lucide.Table, "Chèn bảng", (el) => togglePopover(el, () => {
		const label = h("div", {
			className: "caption",
			textContent: "Chọn số hàng và cột"
		});
		const cells = [];
		const grid = h("div", { className: "grid" });
		for (let r = 1; r <= 8; r++) for (let c = 1; c <= 8; c++) {
			const cell = h("button", {
				type: "button",
				aria: { label: `${r} hàng ${c} cột` }
			});
			cell.onmouseenter = cell.onfocus = () => {
				label.textContent = `${r} hàng × ${c} cột`;
				cells.forEach((x) => x.el.classList.toggle("on", x.r <= r && x.c <= c));
			};
			cell.onclick = () => {
				closePopover();
				run((ch) => ch.insertTable({
					rows: r,
					cols: c,
					withHeaderRow: true
				}));
			};
			cells.push({
				el: cell,
				r,
				c
			});
			grid.append(cell);
		}
		return [grid, label];
	}), { menu: true });
	const linkButton = button(lucide.Link, "Liên kết (Ctrl+K)", (el) => togglePopover(el, () => {
		const input = h("input", {
			type: "text",
			placeholder: "https://…",
			value: editor.getAttributes("link").href || "",
			aria: { label: "Địa chỉ liên kết" }
		});
		const form = h("form", { className: "line" }, input, h("button", {
			type: "submit",
			textContent: "Áp dụng"
		}));
		if (editor.isActive("link")) form.append(h("button", {
			type: "button",
			textContent: "Gỡ",
			onclick: () => {
				closePopover();
				run((c) => c.extendMarkRange("link").unsetLink());
			}
		}));
		const error = h("div", { className: "caption" });
		form.onsubmit = (e) => {
			e.preventDefault();
			let href = input.value.trim();
			if (!href) return;
			if (!/^[a-z][a-z\d+.-]*:/i.test(href)) href = `https://${href}`;
			if (!/^(https?|mailto|tel):/i.test(href)) {
				error.textContent = "Địa chỉ không hợp lệ";
				return;
			}
			closePopover();
			if (editor.state.selection.empty && !editor.isActive("link")) run((c) => c.insertContent({
				type: "text",
				text: href,
				marks: [{
					type: "link",
					attrs: { href }
				}]
			}));
			else run((c) => c.extendMarkRange("link").setLink({ href }));
		};
		return [form, error];
	}), {
		active: () => editor.isActive("link"),
		menu: true
	});
	const [term, replacement] = searchPanel.querySelectorAll("input");
	const count = searchPanel.querySelector("output");
	function toggleSearch(open = searchPanel.hidden) {
		searchPanel.hidden = !open;
		if (open) {
			const { from, to } = editor.state.selection;
			const selected = editor.state.doc.textBetween(from, to, " ");
			if (selected && selected.length < 80) term.value = selected;
			editor.commands.setSearch(term.value);
			term.focus();
			term.select();
		} else {
			editor.commands.setSearch("");
			editor.commands.focus();
		}
	}
	term.oninput = () => editor.commands.setSearch(term.value);
	searchPanel.onkeydown = (e) => {
		if (e.key === "Escape") {
			e.stopPropagation();
			toggleSearch(false);
		}
		if (e.key === "Enter" && e.target === term) editor.commands.searchStep(e.shiftKey ? -1 : 1);
	};
	const actions = {
		prev: () => editor.commands.searchStep(-1),
		next: () => editor.commands.searchStep(1),
		replace: () => editor.commands.replaceCurrent(replacement.value),
		all: () => editor.commands.replaceAll(replacement.value),
		close: () => toggleSearch(false)
	};
	searchPanel.onclick = (e) => actions[e.target.dataset.action]?.();
	updates.push(() => {
		const { term: t, matches, index } = searchKey.getState(editor.state);
		count.textContent = t ? matches.length ? `${index + 1}/${matches.length}` : "Không thấy" : "";
	});
	root.addEventListener("keydown", (e) => {
		if (!(e.ctrlKey || e.metaKey) || e.altKey || !editor.isEditable) return;
		if (e.key.toLowerCase() === "f" && !options().hiddenTools?.includes("search")) {
			e.preventDefault();
			toggleSearch(true);
		}
		if (e.key.toLowerCase() === "k" && !linkButton.hidden) {
			e.preventDefault();
			linkButton.click();
		}
	});
	const align = (img, title, value) => button(img, title, () => run((c) => c.setTextAlign(value)), { active: () => editor.isActive({ textAlign: value }) || value === "left" && ![
		"center",
		"right",
		"justify"
	].some((a) => editor.isActive({ textAlign: a })) });
	bar.append(group(tool("undo", button(lucide.Undo2, "Hoàn tác (Ctrl+Z)", () => run((c) => c.undo()), { enabled: () => editor.can().undo() })), tool("redo", button(lucide.Redo2, "Làm lại (Ctrl+Y)", () => run((c) => c.redo()), { enabled: () => editor.can().redo() }))), group(tool("style", select("Kiểu đoạn", [["0", "Văn bản thường"], ...[
		1,
		2,
		3,
		4
	].map((n) => [`${n}`, `Tiêu đề ${n}`])], () => `${editor.getAttributes("heading").level || 0}`, (v) => run((c) => v === "0" ? c.setParagraph() : c.setHeading({ level: Number(v) })))), tool("font", select("Font chữ", [["", "Mặc định"], ...FONTS.map((f) => [f, f])], () => cleanFont(attr("fontFamily")), (v) => run((c) => v ? c.setFontFamily(`"${v}"`) : c.unsetFontFamily()), "font")), tool("fontSize", select("Cỡ chữ", [["", "Cỡ"], ...SIZES.map((s) => [`${s}pt`, `${s}`])], () => attr("fontSize") || "", (v) => run((c) => v ? c.setFontSize(v) : c.unsetFontSize()), "size"))), group(tool("bold", mark(lucide.Bold, "Đậm (Ctrl+B)", "bold", "toggleBold")), tool("italic", mark(lucide.Italic, "Nghiêng (Ctrl+I)", "italic", "toggleItalic")), tool("underline", mark(lucide.Underline, "Gạch chân (Ctrl+U)", "underline", "toggleUnderline")), tool("strike", mark(lucide.Strikethrough, "Gạch ngang", "strike", "toggleStrike")), tool("subscript", mark(lucide.Subscript, "Chỉ số dưới", "subscript", "toggleSubscript")), tool("superscript", mark(lucide.Superscript, "Chỉ số trên", "superscript", "toggleSuperscript")), tool("color", colorButton(lucide.Baseline, "Màu chữ", () => attr("color"), (v) => run((c) => v ? c.setColor(v) : c.unsetColor()))), tool("highlight", colorButton(lucide.Highlighter, "Tô nền chữ", () => attr("backgroundColor"), (v) => run((c) => v ? c.setBackgroundColor(v) : c.unsetBackgroundColor()))), tool("clearFormat", button(lucide.RemoveFormatting, "Xóa định dạng chữ", () => run((c) => c.unsetAllMarks())))), group(tool("align", align(lucide.TextAlignStart, "Căn trái", "left")), tool("align", align(lucide.TextAlignCenter, "Căn giữa", "center")), tool("align", align(lucide.TextAlignEnd, "Căn phải", "right")), tool("align", align(lucide.TextAlignJustify, "Căn đều", "justify")), tool("lineHeight", select("Giãn dòng", [["", "Giãn dòng"], ...[
		"1",
		"1.15",
		"1.5",
		"2",
		"2.5"
	].map((v) => [v, v])], () => editor.getAttributes("heading").lineHeight || editor.getAttributes("paragraph").lineHeight || "", (v) => run((c) => c.setLineHeight(v || null)), "spacing"))), group(tool("bulletList", mark(lucide.List, "Danh sách", "bulletList", "toggleBulletList")), tool("orderedList", mark(lucide.ListOrdered, "Danh sách đánh số", "orderedList", "toggleOrderedList")), tool("taskList", mark(lucide.ListTodo, "Danh sách việc", "taskList", "toggleTaskList")), tool("indent", button(lucide.ListIndentDecrease, "Giảm thụt lề (Shift+Tab)", () => run((c) => c.changeIndent(-1)))), tool("indent", button(lucide.ListIndentIncrease, "Tăng thụt lề (Tab)", () => run((c) => c.changeIndent(1))))), group(tool("image", button(lucide.Image, "Chèn ảnh", pickImage)), tool("table", tableButton), tool("link", linkButton), tool("quote", mark(lucide.TextQuote, "Trích dẫn", "blockquote", "toggleBlockquote")), tool("divider", button(lucide.Minus, "Đường kẻ ngang", () => run((c) => c.setHorizontalRule()))), tool("pageBreak", button(lucide.SeparatorHorizontal, "Ngắt trang (Ctrl+Enter)", () => run((c) => c.insertPageBreak()))), tool("search", button(lucide.Search, "Tìm và thay (Ctrl+F)", () => toggleSearch()))));
	const text = (label, fn) => {
		const el = h("button", {
			type: "button",
			className: "text",
			textContent: label,
			onclick: () => run(fn)
		});
		el.onmousedown = (e) => e.preventDefault();
		return el;
	};
	const tableTool = (img, title, cmd) => button(img, title, () => run((c) => c[cmd]()), { enabled: () => editor.can()[cmd]() });
	const tableTools = h("div", {
		className: "tools",
		role: "toolbar",
		aria: { label: "Công cụ bảng" }
	}, tableTool(lucide.BetweenHorizontalEnd, "Thêm hàng phía trên", "addRowBefore"), tableTool(lucide.BetweenHorizontalStart, "Thêm hàng phía dưới", "addRowAfter"), tableTool(lucide.BetweenVerticalEnd, "Thêm cột bên trái", "addColumnBefore"), tableTool(lucide.BetweenVerticalStart, "Thêm cột bên phải", "addColumnAfter"), tableTool(lucide.TableCellsMerge, "Gộp ô (kéo chọn nhiều ô trước)", "mergeCells"), tableTool(lucide.TableCellsSplit, "Tách ô", "splitCell"), colorButton(lucide.PaintBucket, "Màu nền ô", () => editor.getAttributes("tableCell").background || editor.getAttributes("tableHeader").background, (v) => run((c) => c.setCellAttribute("background", v))), text("Hàng tiêu đề", (c) => c.toggleHeaderRow()), text("Xóa hàng", (c) => c.deleteRow()), text("Xóa cột", (c) => c.deleteColumn()), text("Xóa bảng", (c) => c.deleteTable()));
	const PAGE = 642;
	const resize = (width) => (c) => {
		const pos = editor.state.selection.from;
		return c.updateAttributes("image", {
			width,
			height: null
		}).setNodeSelection(pos);
	};
	const imageTools = h("div", {
		className: "tools",
		role: "toolbar",
		aria: { label: "Công cụ ảnh" }
	}, ...[
		25,
		50,
		75,
		100
	].map((p) => text(`${p}%`, resize(Math.round(PAGE * p / 100)))), text("Cỡ gốc", resize(null)), text("Xóa ảnh", (c) => c.deleteSelection()));
	context.append(tableTools, imageTools);
	updates.push(() => {
		imageTools.hidden = editor.state.selection.node?.type.name !== "image";
		tableTools.hidden = !imageTools.hidden || !editor.isActive("table");
		context.hidden = imageTools.hidden && tableTools.hidden;
		placeContext();
	});
	function placeContext() {
		if (context.hidden) return;
		const { selection } = editor.state;
		let target;
		if (!imageTools.hidden) target = editor.view.nodeDOM(selection.from);
		else {
			const dom = editor.view.domAtPos(selection.from).node;
			target = (dom.nodeType === 1 ? dom : dom.parentElement).closest("table");
		}
		if (!target) return;
		const r = target.getBoundingClientRect();
		const box = root.getBoundingClientRect();
		const view = scroller.getBoundingClientRect();
		const min = view.top + 6;
		const max = view.bottom - context.offsetHeight - 6;
		let top = r.top - context.offsetHeight - 8;
		if (top < min) top = r.bottom + 8;
		context.style.top = `${Math.max(min, Math.min(top, max)) - box.top}px`;
		const left = r.left - box.left + r.width / 2 - context.offsetWidth / 2;
		context.style.left = `${Math.max(8, Math.min(left, box.width - context.offsetWidth - 8))}px`;
	}
	const moved = () => {
		closePopover();
		placeContext();
	};
	scroller.addEventListener("scroll", moved, { passive: true });
	const observer = new ResizeObserver(moved);
	observer.observe(scroller);
	signal.addEventListener("abort", () => observer.disconnect());
	editor.view.dom.addEventListener("load", placeContext, true);
	const refresh = () => updates.forEach((fn) => fn());
	editor.on("transaction", refresh);
	refresh();
}
// src/core.js
function createWordEditor(root, options) {
	const abort = new AbortController();
	const initial = options();
	let editor;
	let busy = false;
	let limitShown = null;
	let emitted = null;
	let lastValue = initial.value;
	const editable = () => !busy && !options().readOnly && !options().disabled;
	const status = h("span", { role: "status" });
	const count = h("span");
	function setStatus(text, error = null) {
		limitShown = null;
		status.textContent = text;
		status.classList.toggle("error", !!error);
		if (error) options().onError?.(error);
	}
	async function insertImages(files, pos) {
		for (const file of files) {
			setStatus(`Đang tải ảnh ${file.name}…`);
			try {
				const src = await toImageUrl(file, options());
				if (editor.isDestroyed) return;
				const at = Math.min(pos ?? editor.state.selection.to, editor.state.doc.content.size);
				editor.chain().insertContentAt(at, {
					type: "image",
					attrs: {
						src,
						alt: file.name
					}
				}).focus().run();
				setStatus("Đã chèn ảnh");
			} catch (e) {
				if (!editor.isDestroyed) setStatus(`${file.name}: ${e.message}`, e);
				return;
			}
		}
	}
	async function openWord(file) {
		if (!/\.docx$/i.test(file.name)) {
			const error = /* @__PURE__ */ new Error("Chỉ hỗ trợ file .docx");
			setStatus(error.message, error);
			throw error;
		}
		wordButton.disabled = true;
		busy = true;
		editor.setEditable(false, false);
		setStatus(`Đang đọc ${file.name}…`);
		try {
			const { html, images, skipped } = await importWord(file, options());
			if (editor.isDestroyed) return {
				images,
				skipped
			};
			const { maxLength } = options();
			const length = countCharacters((0, _tiptap_core.createDocument)(html, editor.schema));
			if (maxLength != null && length > maxLength) throw Object.assign(/* @__PURE__ */ new Error(`File có ${length} ký tự, vượt giới hạn ${maxLength}`), { shown: true });
			editor.commands.setContent(html);
			setStatus(`Đã nhập ${file.name}: ${images} ảnh` + (skipped ? `, bỏ qua ${skipped} ảnh không hỗ trợ` : ""));
			return {
				images,
				skipped
			};
		} catch (e) {
			const error = e.shown ? e : new Error("Không đọc được file Word này", { cause: e });
			if (!editor.isDestroyed) setStatus(error.message, error);
			throw error;
		} finally {
			busy = false;
			if (!editor.isDestroyed) editor.setEditable(editable(), false);
			wordButton.disabled = false;
		}
	}
	async function save() {
		const { onSave } = options();
		if (!onSave || saveButton.disabled || !editable()) return;
		saveButton.disabled = true;
		setStatus("Đang lưu…");
		try {
			await onSave({
				json: editor.getJSON(),
				html: editor.getHTML()
			});
			setStatus("Đã lưu");
		} catch (e) {
			setStatus(`Chưa lưu được: ${e?.message ?? e}`, e instanceof Error ? e : new Error(String(e)));
		} finally {
			saveButton.disabled = false;
		}
	}
	const print = () => printDocument(editor.getHTML());
	const picker = (accept, multiple, onFiles) => {
		const input = h("input", {
			type: "file",
			accept,
			multiple,
			hidden: true
		});
		input.onchange = () => {
			const files = [...input.files];
			input.value = "";
			if (files.length) onFiles(files);
		};
		return input;
	};
	const wordInput = picker(".docx", false, ([file]) => openWord(file).catch(() => {}));
	const imageInput = picker(IMAGE_TYPES.join(","), true, (files) => insertImages(files));
	const button = (textContent, onclick, className = "text") => h("button", {
		type: "button",
		className,
		textContent,
		onclick
	});
	const wordButton = button("Mở file Word", () => wordInput.click());
	const saveButton = button("Lưu", save, "text primary");
	const printButton = button("In / PDF", print);
	wordButton.dataset.tool = "openWord";
	printButton.dataset.tool = "print";
	const bar = h("div", {
		className: "rwe-toolbar",
		role: "toolbar",
		aria: { label: "Định dạng" }
	});
	const context = h("div", {
		className: "rwe-context",
		hidden: true
	});
	const action = (label, name) => {
		const el = button(label);
		el.dataset.action = name;
		return el;
	};
	const field = (label) => h("input", {
		type: "text",
		placeholder: label,
		aria: { label }
	});
	const searchPanel = h("div", {
		className: "rwe-search",
		role: "search",
		hidden: true
	}, h("div", { className: "line" }, field("Tìm"), h("output"), action("Trước", "prev"), action("Sau", "next"), action("Đóng", "close")), h("div", { className: "line" }, field("Thay bằng"), action("Thay", "replace"), action("Thay tất cả", "all")));
	const scroller = h("div", { className: "rwe-scroll" });
	const header = h("div", { className: "rwe-header" }, h("div", { className: "rwe-file" }, wordButton, printButton, saveButton), bar);
	root.append(header, h("div", { className: "rwe-body" }, scroller, searchPanel), h("div", { className: "rwe-footer" }, status, count), context, wordInput, imageInput);
	editor = new _tiptap_core.Editor({
		element: scroller,
		extensions: createExtensions({
			insertImages,
			placeholder: () => options().placeholder ?? "Nhập nội dung hoặc mở một file Word…",
			getLimit: () => options().maxLength,
			onLimitReached: (limit) => {
				setStatus(`Đã đạt giới hạn ${limit} ký tự`);
				limitShown = limit;
			},
			allowBase64: !initial.uploadImage
		}),
		content: initial.value ?? initial.defaultValue ?? "",
		editable: editable(),
		autofocus: initial.autoFocus ? "end" : false,
		editorProps: { attributes: {
			class: "rwe-content",
			"aria-label": "Nội dung tài liệu",
			spellcheck: String(!!initial.spellCheck)
		} }
	});
	createToolbar(editor, {
		root,
		bar,
		context,
		searchPanel,
		scroller,
		options,
		signal: abort.signal,
		pickImage: () => imageInput.click()
	});
	function snapshot() {
		const { doc } = editor.state;
		const cache = {};
		return {
			editor,
			characters: countCharacters(doc),
			get json() {
				return cache.json ??= doc.toJSON();
			},
			get html() {
				return cache.html ??= editor.getHTML();
			},
			cache
		};
	}
	function showCount() {
		const { maxLength } = options();
		const text = editor.getText({ blockSeparator: "\n" }).trim();
		const characters = countCharacters(editor.state.doc);
		count.textContent = `${characters}${maxLength != null ? `/${maxLength}` : ""} ký tự · ${text ? text.split(/\s+/).length : 0} từ`;
		if (limitShown != null && (limitShown !== maxLength || characters < maxLength)) setStatus("");
		count.classList.toggle("error", maxLength != null && characters > maxLength);
	}
	editor.on("update", () => {
		showCount();
		const { cache, ...rest } = Object.getOwnPropertyDescriptors(snapshot());
		emitted = cache.value;
		options().onChange?.(Object.defineProperties({}, rest));
	});
	function setContent(content) {
		editor.chain().setMeta("ignoreLimit", true).setContent(content ?? "", { emitUpdate: false }).run();
		emitted = null;
		showCount();
	}
	root.addEventListener("focusin", (e) => {
		if (!root.contains(e.relatedTarget)) options().onFocus?.(editor);
	}, { signal: abort.signal });
	root.addEventListener("focusout", (e) => {
		if (!root.contains(e.relatedTarget)) options().onBlur?.(editor);
	}, { signal: abort.signal });
	root.addEventListener("keydown", (e) => {
		if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && options().onSave) {
			e.preventDefault();
			save();
		}
	}, { signal: abort.signal });
	return {
		editor,
		print,
		openWord,
		setContent,
		sync() {
			const { value, onSave, disabled, hiddenTools = [] } = options();
			if (editor.isEditable !== editable()) editor.setEditable(editable(), false);
			header.inert = !!disabled;
			saveButton.hidden = !onSave;
			header.querySelectorAll("[data-tool]").forEach((el) => {
				el.hidden = hiddenTools.includes(el.dataset.tool);
			});
			if (value !== lastValue) {
				lastValue = value;
				const echoed = emitted && (value === emitted.json || value === emitted.html);
				if (value !== void 0 && !echoed) setContent(value);
			}
			showCount();
		},
		destroy() {
			abort.abort();
			editor.destroy();
			root.replaceChildren();
		}
	};
}
// src/WordEditor.jsx
var WordEditor = (0, react.forwardRef)(function WordEditor(props, ref) {
	const { className = "", style, height = "80vh", readOnly, disabled, id } = props;
	const root = (0, react.useRef)(null);
	const instance = (0, react.useRef)(null);
	const latest = (0, react.useRef)(props);
	(0, react.useEffect)(() => {
		latest.current = props;
	});
	(0, react.useEffect)(() => {
		const created = createWordEditor(root.current, () => latest.current);
		instance.current = created;
		latest.current.onReady?.(created.editor);
		return () => {
			instance.current = null;
			created.destroy();
		};
	}, []);
	(0, react.useEffect)(() => {
		instance.current?.sync();
	});
	(0, react.useImperativeHandle)(ref, () => ({
		get editor() {
			return instance.current?.editor ?? null;
		},
		getJSON: () => instance.current?.editor.getJSON() ?? null,
		getHTML: () => instance.current?.editor.getHTML() ?? "",
		setContent: (content) => instance.current?.setContent(content),
		openWord: (file) => instance.current ? instance.current.openWord(file) : Promise.reject(/* @__PURE__ */ new Error("Editor chưa sẵn sàng")),
		print: () => instance.current?.print(),
		focus: () => {
			instance.current?.editor.commands.focus();
		}
	}), []);
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
		ref: root,
		id,
		"aria-disabled": disabled || void 0,
		className: [
			"rwe",
			readOnly && "rwe-readonly",
			disabled && "rwe-disabled",
			className
		].filter(Boolean).join(" "),
		style: {
			height,
			...style
		}
	});
});
exports.WordEditor = WordEditor;
exports.importWord = importWord;
