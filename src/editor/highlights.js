/**
 * Draws colour ranges with the CSS Custom Highlight API.
 */
import { getTokens } from '../tokens';

const TEXT_NODE = 3;
const registries = new WeakMap();

/**
 * Gets the document of the editor canvas, which is an iframe in most editors.
 *
 * @return {Document} The canvas document.
 */
export function getCanvasDocument() {
	const frame = document.querySelector( 'iframe[name="editor-canvas"]' );
	return frame?.contentDocument ?? document;
}

/**
 * Checks whether highlights can be drawn in a document.
 *
 * `window.hmCodeHighlightingForceFallback` turns the support off, so the preview can be tested.
 *
 * @param {Document} doc The canvas document.
 * @return {boolean} Whether the Custom Highlight API is available.
 */
export function supportsHighlights( doc ) {
	const win = doc.defaultView;
	return (
		! window.hmCodeHighlightingForceFallback &&
		!! win?.CSS?.highlights &&
		!! win.Highlight
	);
}

/**
 * Gets the pieces of text in a code element, leaving out RichText placeholders.
 *
 * RichText shows each newline as a `<br>`, so those count as one character.
 *
 * @param {Element} code The code element.
 * @return {Array<{node: Node, text: string, isBreak: boolean}>} The pieces in document order.
 */
export function getSegments( code ) {
	const { NodeFilter } = code.ownerDocument.defaultView;
	const walker = code.ownerDocument.createTreeWalker(
		code,
		NodeFilter.SHOW_ALL,
		{
			acceptNode: ( node ) => {
				if ( node.nodeType !== TEXT_NODE && node.nodeName !== 'BR' ) {
					return NodeFilter.FILTER_SKIP;
				}
				return node.parentElement?.closest(
					'[data-rich-text-placeholder]'
				)
					? NodeFilter.FILTER_REJECT
					: NodeFilter.FILTER_ACCEPT;
			},
		}
	);
	const segments = [];
	for ( let node = walker.nextNode(); node; node = walker.nextNode() ) {
		const isBreak = node.nodeName === 'BR';
		segments.push( { node, text: isBreak ? '\n' : node.data, isBreak } );
	}
	return segments;
}

/**
 * Finds the DOM boundary point for a position in the joined text.
 *
 * @param {Array}    segments The pieces from `getSegments`.
 * @param {number[]} starts   The start position of each piece.
 * @param {number}   position The position in the joined text.
 * @param {boolean}  isEnd    Whether the position ends a range, so it may sit at the end of a piece.
 * @return {{node: Node, offset: number}|null} The boundary point.
 */
function locate( segments, starts, position, isEnd ) {
	const index = segments.findIndex( ( { text }, i ) =>
		isEnd
			? position > starts[ i ] && position <= starts[ i ] + text.length
			: position >= starts[ i ] && position < starts[ i ] + text.length
	);
	if ( index < 0 ) {
		return null;
	}

	const { node, isBreak } = segments[ index ];
	if ( isBreak ) {
		const offset = Array.prototype.indexOf.call(
			node.parentNode.childNodes,
			node
		);
		return { node: node.parentNode, offset: isEnd ? offset + 1 : offset };
	}
	return { node, offset: position - starts[ index ] };
}

/**
 * Creates a range for each token.
 *
 * @param {Document} doc      The canvas document.
 * @param {Array}    segments The pieces from `getSegments`.
 * @param {Object[]} tokens   Ranges with `start`, `end` and `role`.
 * @return {Array<{role: string, range: Range}>} The ranges.
 */
function buildRanges( doc, segments, tokens ) {
	let position = 0;
	const starts = segments.map( ( { text } ) => {
		const start = position;
		position += text.length;
		return start;
	} );

	return tokens.flatMap( ( { start, end, role } ) => {
		const from = locate( segments, starts, start, false );
		const to = locate( segments, starts, end, true );
		if ( ! from || ! to ) {
			return [];
		}
		const range = doc.createRange();
		range.setStart( from.node, from.offset );
		range.setEnd( to.node, to.offset );
		return [ { role, range } ];
	} );
}

/**
 * Gets the highlight objects and block ranges kept for a document.
 *
 * @param {Document} doc The canvas document.
 * @return {{highlights: Map<string, Highlight>, blocks: Map<string, Array>}} The registry.
 */
function getRegistry( doc ) {
	let registry = registries.get( doc );
	if ( ! registry ) {
		registry = { highlights: new Map(), blocks: new Map() };
		registries.set( doc, registry );
	}
	return registry;
}

/**
 * Removes the ranges that a block added to a document.
 *
 * @param {Document} doc      The canvas document.
 * @param {string}   clientId The block's client ID.
 */
export function clearBlockHighlights( doc, clientId ) {
	const registry = registries.get( doc );
	registry?.blocks.get( clientId )?.forEach( ( { role, range } ) => {
		registry.highlights.get( role )?.delete( range );
	} );
	registry?.blocks.delete( clientId );
}

/**
 * Colours a code element.
 *
 * @param {Document} doc      The canvas document.
 * @param {string}   clientId The block's client ID.
 * @param {Element}  code     The live code element.
 * @param {string}   language A language name or `auto`.
 * @param {boolean}  draw     Whether to add the ranges, or only detect the language.
 * @return {string} The language that was used.
 */
export function highlightBlock( doc, clientId, code, language, draw = true ) {
	clearBlockHighlights( doc, clientId );

	const segments = getSegments( code );
	const text = segments.map( ( segment ) => segment.text ).join( '' );
	const result = getTokens( text, language );

	if ( ! draw ) {
		return result.language;
	}

	const registry = getRegistry( doc );
	const ranges = buildRanges( doc, segments, result.tokens );
	ranges.forEach( ( { role, range } ) => {
		let highlight = registry.highlights.get( role );
		if ( ! highlight ) {
			highlight = new doc.defaultView.Highlight();
			registry.highlights.set( role, highlight );
			doc.defaultView.CSS.highlights.set(
				`hm-code-${ role }`,
				highlight
			);
		}
		highlight.add( range );
	} );
	registry.blocks.set( clientId, ranges );

	return result.language;
}
