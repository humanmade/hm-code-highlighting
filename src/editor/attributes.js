/**
 * Adds the highlighting attributes to the Code block.
 *
 * @param {Object} settings The block settings.
 * @param {string} name     The block name.
 * @return {Object} The block settings.
 */
export function addAttributes( settings, name ) {
	if ( name !== 'core/code' ) {
		return settings;
	}

	return {
		...settings,
		attributes: {
			...settings.attributes,
			language: { type: 'string' },
			highlightScheme: { type: 'string' },
		},
	};
}
