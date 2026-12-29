/**
 * The Highlighted code variation of the Code block.
 */
import { __ } from '@wordpress/i18n';

export default {
	name: 'hm-highlighted-code',
	title: __( 'Highlighted code', 'hm-code-highlighting' ),
	description: __(
		'Display code with syntax highlighting.',
		'hm-code-highlighting'
	),
	icon: (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 24 24"
			width="24"
			height="24"
			aria-hidden="true"
			focusable="false"
		>
			<path d="M20.8 10.7l-4.3-4.3-1.1 1.1 4.3 4.3c.1.1.1.3 0 .4l-4.3 4.3 1.1 1.1 4.3-4.3c.7-.8.7-1.9 0-2.6zM4.2 11.8l4.3-4.3-1-1-4.3 4.3c-.7.7-.7 1.8 0 2.5l4.3 4.3 1.1-1.1-4.3-4.3c-.2-.1-.2-.3-.1-.4z" />
			<path d="M10 17.5l1.2-11h1.5l-1.2 11z" />
		</svg>
	),
	attributes: { language: 'auto' },
	scope: [ 'inserter', 'transform', 'block' ],
	isActive: ( attributes ) => !! attributes.language,
	keywords: [
		__( 'syntax', 'hm-code-highlighting' ),
		__( 'highlight', 'hm-code-highlighting' ),
		__( 'code', 'hm-code-highlighting' ),
	],
};
