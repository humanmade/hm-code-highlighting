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
 * Gets the highlight objects and block entries kept for a document.
 *
 * @param {Document} doc The canvas document.
 * @return {{highlights: Map<string, Highlight>, blocks: Map<string, Object>, observer: ?MutationObserver, frameId: ?number}} The registry.
 */
function getRegistry( doc ) {
	let registry = registries.get( doc );
	if ( ! registry ) {
		registry = {
			highlights: new Map(),
			blocks: new Map(),
			observer: null,
			frameId: null,
		};
		registries.set( doc, registry );
	}
	return registry;
}

/**
 * Checks that a block's ranges still cover its code element.
 *
 * A range collapses or moves outside the code element when React moves the code element or one
 * of its ancestors. That affects every range at once, so only the first and last are checked.
 *
 * @param {{code: Element, ranges: Array<{range: Range}>}} entry A block entry from the registry.
 * @return {boolean} Whether the checked ranges are intact.
 */
export function hasValidRanges( { code, ranges } ) {
	return (
		code.isConnected &&
		[ ranges[ 0 ], ranges.at( -1 ) ]
			.filter( Boolean )
			.every(
				( { range } ) =>
					! range.collapsed &&
					code.contains( range.startContainer ) &&
					code.contains( range.endContainer )
			)
	);
}

/**
 * Redraws the blocks whose ranges are no longer valid.
 *
 * @param {Object} registry The registry for a document.
 */
function redrawInvalidBlocks( registry ) {
	[ ...registry.blocks.values() ]
		.filter( ( entry ) => ! hasValidRanges( entry ) )
		.forEach( ( { redraw } ) => redraw?.() );
}

/**
 * Starts watching a document for DOM changes outside the code elements.
 *
 * Changes inside a code element are edits, which the block redraws for itself. Anything else, such
 * as moving a block or one of its ancestors, is followed by a check of every block's ranges.
 *
 * @param {Document} doc      The canvas document.
 * @param {Object}   registry The registry for the document.
 */
function observe( doc, registry ) {
	if ( registry.observer ) {
		return;
	}

	registry.observer = new doc.defaultView.MutationObserver( ( records ) => {
		if ( registry.frameId !== null ) {
			return;
		}
		const codes = [ ...registry.blocks.values() ].map(
			( { code } ) => code
		);
		const isEdit = ( { target } ) =>
			codes.some( ( code ) => code.contains( target ) );
		if ( records.every( isEdit ) ) {
			return;
		}
		registry.frameId = window.requestAnimationFrame( () => {
			registry.frameId = null;
			redrawInvalidBlocks( registry );
		} );
	} );
	registry.observer.observe( doc.body, { childList: true, subtree: true } );
}

/**
 * Stops watching a document.
 *
 * @param {Object} registry The registry for the document.
 */
function unobserve( registry ) {
	registry.observer?.disconnect();
	registry.observer = null;
	if ( registry.frameId !== null ) {
		window.cancelAnimationFrame( registry.frameId );
		registry.frameId = null;
	}
}

/**
 * Removes the ranges that a block added to a document, keeping its entry.
 *
 * @param {Object} registry The registry for the document.
 * @param {string} clientId The block's client ID.
 */
function removeRanges( registry, clientId ) {
	registry.blocks.get( clientId )?.ranges.forEach( ( { role, range } ) => {
		registry.highlights.get( role )?.delete( range );
	} );
}

/**
 * Removes the ranges that a block added to a document, and stops watching the document when no
 * block is left in it.
 *
 * @param {Document} doc      The canvas document.
 * @param {string}   clientId The block's client ID.
 */
export function clearBlockHighlights( doc, clientId ) {
	const registry = registries.get( doc );
	if ( ! registry ) {
		return;
	}
	removeRanges( registry, clientId );
	registry.blocks.delete( clientId );
	if ( ! registry.blocks.size ) {
		unobserve( registry );
	}
}

/**
 * Colours a code element.
 *
 * @param {Document}      doc      The canvas document.
 * @param {string}        clientId The block's client ID.
 * @param {Element}       code     The live code element.
 * @param {string}        language A language name or `auto`.
 * @param {boolean}       draw     Whether to add the ranges, or only detect the language.
 * @param {?(() => void)} redraw   Called to draw the block again when its ranges stop being valid.
 * @return {string} The language that was used.
 */
export function highlightBlock(
	doc,
	clientId,
	code,
	language,
	draw = true,
	redraw = null
) {
	const registry = getRegistry( doc );
	removeRanges( registry, clientId );
	registry.blocks.delete( clientId );

	const segments = getSegments( code );
	const text = segments.map( ( segment ) => segment.text ).join( '' );
	const result = getTokens( text, language );

	if ( ! draw ) {
		if ( ! registry.blocks.size ) {
			unobserve( registry );
		}
		return result.language;
	}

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
	registry.blocks.set( clientId, { code, ranges, redraw } );
	if ( redraw ) {
		observe( doc, registry );
	}

	return result.language;
}
