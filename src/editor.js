/**
 * Block editor entry point.
 */
import { addFilter } from '@wordpress/hooks';
import { registerBlockVariation } from '@wordpress/blocks';
import { withHighlighting } from './editor/with-highlighting';
import { addAttributes } from './editor/attributes';
import { withSchemeClass } from './editor/with-scheme-class';
import variation from './editor/variation';

addFilter(
	'blocks.registerBlockType',
	'hm-code-highlighting/attributes',
	addAttributes
);
addFilter(
	'editor.BlockListBlock',
	'hm-code-highlighting/scheme-class',
	withSchemeClass
);
addFilter(
	'editor.BlockEdit',
	'hm-code-highlighting/highlighting',
	withHighlighting
);

registerBlockVariation( 'core/code', variation );
