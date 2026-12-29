const { expect } = require( '@playwright/test' );

const PHP_SOURCE = [
	'<?php',
	'// Greet someone by name.',
	'function greet( string $name ): string {',
	"\treturn sprintf( 'Hello, %s!', $name );",
	'}',
	'',
	"echo greet( 'World' );",
].join( '\n' );

/**
 * Block markup for a core Code block. The source is escaped the way the block
 * saves it.
 *
 * @param {string}  source     The code as it should read.
 * @param {Object}  attributes Block attributes (language, highlightScheme).
 * @param {boolean} escaped    Whether the source is already escaped markup.
 * @return {string} Serialized block markup.
 */
function codeBlock( source, attributes = {}, escaped = false ) {
	const json = Object.keys( attributes ).length
		? ` ${ JSON.stringify( attributes ) }`
		: '';
	const html = escaped
		? source
		: source
				.replace( /&/g, '&amp;' )
				.replace( /</g, '&lt;' )
				.replace( />/g, '&gt;' );
	return `<!-- wp:code${ json } -->\n<pre class="wp-block-code"><code>${ html }</code></pre>\n<!-- /wp:code -->`;
}

/**
 * Opens a post in the editor with the welcome guide off.
 *
 * @param {import('@playwright/test').Page} page       Page to use.
 * @param {number}                          id         Post ID.
 * @param {boolean}                         fullscreen Whether to hide the admin menu.
 */
async function openEditor( page, id, fullscreen = false ) {
	await page.goto( `/wp-admin/post.php?post=${ id }&action=edit` );
	await page.waitForFunction(
		() => window.wp?.data?.select( 'core/block-editor' )?.getBlocks(),
		null,
		{ timeout: 60000 }
	);
	await page.evaluate( ( fullscreenMode ) => {
		const { dispatch } = window.wp.data;
		dispatch( 'core/preferences' ).set(
			'core/edit-post',
			'welcomeGuide',
			false
		);
		dispatch( 'core/preferences' ).set(
			'core/edit-post',
			'fullscreenMode',
			fullscreenMode
		);
	}, fullscreen );
	await page
		.locator( 'iframe[name="editor-canvas"]' )
		.waitFor( { state: 'attached' } );
}

/**
 * Gets the number of ranges in a Custom Highlight registered in the canvas.
 *
 * @param {import('@wordpress/e2e-test-utils-playwright').Editor} editor Editor utility.
 * @param {string}                                                role   Token role.
 * @return {Promise<number>} Number of ranges.
 */
function highlightSize( editor, role ) {
	return editor.canvas
		.locator( 'body' )
		.evaluate(
			( body, name ) =>
				body.ownerDocument.defaultView.CSS.highlights?.get( name )
					?.size ?? 0,
			`hm-code-${ role }`
		);
}

/**
 * Gets the text covered by each range in a Custom Highlight registered in the canvas.
 *
 * `perBlock` lists the range text inside each Code block in document order. A range that
 * lost its text when its node moved is `collapsed` and sits outside every block.
 *
 * @param {import('@wordpress/e2e-test-utils-playwright').Editor} editor Editor utility.
 * @param {string}                                                role   Token role.
 * @return {Promise<{texts: string[], perBlock: string[][], collapsed: number}>} The range text.
 */
function highlightRanges( editor, role ) {
	return editor.canvas.locator( 'body' ).evaluate( ( body, name ) => {
		const doc = body.ownerDocument;
		const ranges = [
			...( doc.defaultView.CSS.highlights?.get( name ) ?? [] ),
		];
		const blocks = [
			...doc.querySelectorAll( '[data-type="core/code"] code' ),
		];
		return {
			texts: ranges.map( ( range ) => range.toString() ),
			perBlock: blocks.map( ( block ) =>
				ranges
					.filter( ( range ) =>
						block.contains( range.commonAncestorContainer )
					)
					.map( ( range ) => range.toString() )
			),
			collapsed: ranges.filter( ( range ) => range.collapsed ).length,
		};
	}, `hm-code-${ role }` );
}

/**
 * Gets the attributes of the selected block.
 *
 * @param {import('@playwright/test').Page} page Page to read from.
 * @return {Promise<Object>} The attributes.
 */
function selectedAttributes( page ) {
	return page.evaluate(
		() =>
			window.wp.data.select( 'core/block-editor' ).getSelectedBlock()
				?.attributes
	);
}

/**
 * Opens the language dropdown in the block toolbar.
 *
 * @param {import('@playwright/test').Page} page Page to use.
 */
async function openLanguageMenu( page ) {
	// Moving the mouse brings the toolbar back after typing hides it.
	await page.mouse.move( 600, 300 );
	await page.mouse.move( 640, 340 );
	await page.getByRole( 'button', { name: 'Code language' } ).click();
	await expect( page.getByRole( 'menuitemradio' ).first() ).toBeVisible();
}

/**
 * Picks a language in the block toolbar dropdown.
 *
 * @param {import('@playwright/test').Page} page  Page to use.
 * @param {string}                          label Language label.
 */
async function chooseLanguage( page, label ) {
	await openLanguageMenu( page );
	await page
		.getByRole( 'menuitemradio', { name: label, exact: true } )
		.click();
}

/**
 * Opens the block settings sidebar.
 *
 * @param {import('@playwright/test').Page} page Page to use.
 */
async function openBlockSidebar( page ) {
	await page.evaluate( () =>
		window.wp.data
			.dispatch( 'core/edit-post' )
			.openGeneralSidebar( 'edit-post/block' )
	);
}

/**
 * Reads the text of every code element on the front end.
 *
 * @param {import('@playwright/test').Page} page Page to read from.
 * @return {Promise<string[]>} The text content of each code element.
 */
function codeTexts( page ) {
	return page
		.locator( 'pre.wp-block-code > code' )
		.evaluateAll( ( els ) => els.map( ( el ) => el.textContent ) );
}

module.exports = {
	PHP_SOURCE,
	chooseLanguage,
	codeBlock,
	codeTexts,
	highlightRanges,
	highlightSize,
	openBlockSidebar,
	openEditor,
	openLanguageMenu,
	selectedAttributes,
};
