/**
 * Frontend script: wraps highlighted code in colour spans.
 */
import { getTokens } from './tokens';

const SELECTOR =
	'pre.wp-block-code > code[data-hm-language]:not([data-hm-highlighted])';

/**
 * Gets the text nodes inside an element, in document order.
 *
 * @param {Element} element The element to walk.
 * @return {Text[]} The text nodes.
 */
function getTextNodes( element ) {
	const walker = element.ownerDocument.createTreeWalker(
		element,
		window.NodeFilter.SHOW_TEXT
	);
	const nodes = [];
	for ( let node = walker.nextNode(); node; node = walker.nextNode() ) {
		nodes.push( node );
	}
	return nodes;
}

/**
 * Wraps the token ranges in spans by splitting text nodes at the range edges.
 *
 * Only text nodes are replaced, so inline elements such as links stay in place.
 *
 * @param {Text[]}   nodes  The text nodes of the code element.
 * @param {Object[]} tokens Ranges with `start`, `end` and `role`, in order.
 */
function wrapTokens( nodes, tokens ) {
	const doc = nodes[ 0 ].ownerDocument;
	let first = 0;
	let nodeStart = 0;

	nodes.forEach( ( node ) => {
		const nodeEnd = nodeStart + node.data.length;

		while ( first < tokens.length && tokens[ first ].end <= nodeStart ) {
			first++;
		}

		const fragment = doc.createDocumentFragment();
		let position = nodeStart;
		let changed = false;

		for (
			let i = first;
			i < tokens.length && tokens[ i ].start < nodeEnd;
			i++
		) {
			const start = Math.max( tokens[ i ].start, nodeStart );
			const end = Math.min( tokens[ i ].end, nodeEnd );
			if ( start > position ) {
				fragment.append(
					node.data.slice( position - nodeStart, start - nodeStart )
				);
			}
			const span = doc.createElement( 'span' );
			span.className = `hm-code-token hm-code-${ tokens[ i ].role }`;
			span.textContent = node.data.slice(
				start - nodeStart,
				end - nodeStart
			);
			fragment.append( span );
			position = end;
			changed = true;
		}

		if ( changed ) {
			if ( position < nodeEnd ) {
				fragment.append( node.data.slice( position - nodeStart ) );
			}
			node.replaceWith( fragment );
		}

		nodeStart = nodeEnd;
	} );
}

/**
 * Highlights every unprocessed highlighted code block inside a root.
 *
 * @param {Document|Element} root Where to look for code blocks.
 */
export function highlight( root = document ) {
	root.querySelectorAll( SELECTOR ).forEach( ( code ) => {
		const nodes = getTextNodes( code );
		const text = nodes.map( ( node ) => node.data ).join( '' );
		const language = code.dataset.hmLanguage;
		const { language: detected, tokens } = getTokens( text, language );

		code.dataset.hmHighlighted = '';
		if ( language === 'auto' && detected ) {
			code.dataset.hmDetectedLanguage = detected;
		}
		if ( nodes.length && tokens.length ) {
			wrapTokens( nodes, tokens );
		}
	} );
}

window.hmCodeHighlighting = { highlight };

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', () => highlight() );
} else {
	highlight();
}
