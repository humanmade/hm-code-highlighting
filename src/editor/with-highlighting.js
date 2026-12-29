/**
 * Adds live highlighting and the highlighting controls to the Code block editor.
 */
import { createHigherOrderComponent } from '@wordpress/compose';
import Controls from './controls';
import FallbackPreview from './fallback-preview';
import { getCanvasDocument, supportsHighlights } from './highlights';
import { useCodeHighlights } from './use-code-highlights';

/**
 * Renders the block editor for a Code block that has a language.
 *
 * @param {Object}    props           The block edit props.
 * @param {Component} props.BlockEdit The original block edit component.
 * @return {Element} The editor.
 */
function HighlightedCodeEdit( { BlockEdit, ...props } ) {
	const { clientId, attributes, isSelected } = props;
	const detected = useCodeHighlights( {
		clientId,
		content: attributes.content,
		language: attributes.language,
	} );
	const showPreview =
		! isSelected && ! supportsHighlights( getCanvasDocument() );

	return (
		<>
			{ showPreview ? (
				<FallbackPreview { ...props } />
			) : (
				<BlockEdit { ...props } />
			) }
			{ isSelected && <Controls { ...props } detected={ detected } /> }
		</>
	);
}

export const withHighlighting = createHigherOrderComponent(
	( BlockEdit ) => ( props ) => {
		if ( props.name !== 'core/code' || ! props.attributes.language ) {
			return <BlockEdit { ...props } />;
		}

		return <HighlightedCodeEdit BlockEdit={ BlockEdit } { ...props } />;
	},
	'withHighlighting'
);
