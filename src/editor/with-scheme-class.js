/**
 * Adds the colour scheme classes to the editor wrapper of highlighted Code blocks.
 */
import { createHigherOrderComponent } from '@wordpress/compose';
import { getScheme } from './settings';

export const withSchemeClass = createHigherOrderComponent(
	( BlockListBlock ) => ( props ) => {
		if ( props.name !== 'core/code' || ! props.attributes.language ) {
			return <BlockListBlock { ...props } />;
		}

		const className = [
			props.className,
			'hm-code-highlighting',
			`hm-code-scheme-${ getScheme( props.attributes ) }`,
		]
			.filter( Boolean )
			.join( ' ' );

		return <BlockListBlock { ...props } className={ className } />;
	},
	'withSchemeClass'
);
