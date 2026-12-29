/**
 * A highlighted preview of a Code block for editors without the Custom Highlight API.
 */
import { useBlockProps } from '@wordpress/block-editor';
import { create } from '@wordpress/rich-text';
import { getTokens } from '../tokens';

/**
 * Splits code into plain text and colour spans.
 *
 * @param {string}   text   The code.
 * @param {Object[]} tokens Ranges with `start`, `end` and `role`.
 * @return {Array} React children.
 */
function renderTokens( text, tokens ) {
	const children = [];
	let position = 0;

	tokens.forEach( ( { start, end, role }, index ) => {
		if ( start > position ) {
			children.push( text.slice( position, start ) );
		}
		children.push(
			<span key={ index } className={ `hm-code-token hm-code-${ role }` }>
				{ text.slice( start, end ) }
			</span>
		);
		position = end;
	} );

	if ( position < text.length ) {
		children.push( text.slice( position ) );
	}

	return children;
}

/**
 * Shows the code of an unselected block with colour spans.
 *
 * @param {Object} props            The block edit props.
 * @param {Object} props.attributes The block attributes.
 * @return {Element} The preview.
 */
export default function FallbackPreview( { attributes } ) {
	const blockProps = useBlockProps( { className: 'wp-block-code' } );
	const { text } = create( {
		html: attributes.content ?? '',
		preserveWhiteSpace: true,
	} );
	const { tokens } = getTokens( text, attributes.language );

	return (
		<pre { ...blockProps }>
			<code>{ renderTokens( text, tokens ) }</code>
		</pre>
	);
}
