/**
 * Editor settings and colour scheme choices.
 */
import { __, sprintf } from '@wordpress/i18n';

const SCHEME_LABELS = {
	theme: __( 'Theme colours', 'hm-code-highlighting' ),
	light: __( 'Light', 'hm-code-highlighting' ),
	dark: __( 'Dark', 'hm-code-highlighting' ),
	system: __( 'Match system', 'hm-code-highlighting' ),
};

/**
 * Gets the scheme used by blocks that do not choose one.
 *
 * @return {string} A scheme name.
 */
export function getDefaultScheme() {
	const scheme = window.hmCodeHighlightingSettings?.defaultScheme;
	return SCHEME_LABELS[ scheme ] ? scheme : 'theme';
}

/**
 * Gets the scheme a block uses.
 *
 * @param {Object} attributes The block attributes.
 * @return {string} A scheme name.
 */
export function getScheme( attributes ) {
	return SCHEME_LABELS[ attributes.highlightScheme ]
		? attributes.highlightScheme
		: getDefaultScheme();
}

/**
 * Gets the options for the scheme select control.
 *
 * @return {Array<{value: string, label: string}>} The options.
 */
export function getSchemeOptions() {
	return [
		{
			value: '',
			label: sprintf(
				/* translators: %s: name of the colour scheme used by default. */
				__( 'Site default (%s)', 'hm-code-highlighting' ),
				SCHEME_LABELS[ getDefaultScheme() ]
			),
		},
		...Object.entries( SCHEME_LABELS ).map( ( [ value, label ] ) => ( {
			value,
			label,
		} ) ),
	];
}
