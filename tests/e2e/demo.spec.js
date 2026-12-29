/**
 * Slow, human-paced walkthrough for the README video. Skipped unless
 * HMCH_VIDEO is set; run it with `HMCH_VIDEO=1 npx playwright test demo`.
 */
const { test, expect } = require( './utils/test' );
const {
	codeBlock,
	openBlockSidebar,
	openEditor,
} = require( './utils/highlighting' );

const TYPED_PHP = [
	'<?php',
	'// Greet someone by name.',
	'function greet( string $name ): string {',
	"    return sprintf( 'Hello, %s!', $name );",
	'}',
	'',
	'$names = [ "Ada", "Grace" ];',
	'foreach ( $names as $name ) {',
	'    echo greet( $name ) . PHP_EOL;',
	'}',
].join( '\n' );

const JS_SOURCE = `const total = [ 1, 2, 3 ].reduce( ( sum, n ) => sum + n, 0 );

// Logs 6.
console.log( \`Total: \${ total }\` );`;

const CSS_SOURCE = `.wp-block-code {
	border-radius: 4px;
	color: #1e2430;
	padding: 1em;
}`;

const DIFF_SOURCE = `--- a/greet.php
+++ b/greet.php
@@ -1,3 +1,3 @@
-echo 'Hello';
+echo greet( 'World' );
 return true;`;

const pause = ( page, ms = 1000 ) => page.waitForTimeout( ms );

test.use( {
	viewport: { width: 1280, height: 800 },
	video: { mode: 'on', size: { width: 1280, height: 800 } },
} );

test.describe( 'Demo walkthrough', () => {
	test.skip(
		! process.env.HMCH_VIDEO,
		'Set HMCH_VIDEO=1 to record the demo.'
	);

	test( 'writes a highlighted block and shows the result', async ( {
		createPost,
		editor,
		page,
	} ) => {
		test.setTimeout( 120000 );

		const post = await createPost( {
			title: 'Highlighting code in WordPress',
			status: 'draft',
			keepTitle: true,
			content: [
				'<!-- wp:paragraph -->\n<p></p>\n<!-- /wp:paragraph -->',
				codeBlock( JS_SOURCE, { language: 'auto' } ),
				codeBlock( CSS_SOURCE, {
					language: 'css',
					highlightScheme: 'dark',
				} ),
				codeBlock( DIFF_SOURCE, { language: 'diff' } ),
			].join( '\n\n' ),
		} );
		await openEditor( page, post.id, true );
		await pause( page );

		// Insert the variation from the inserter into the empty paragraph.
		await editor.canvas
			.locator( 'p[data-type="core/paragraph"]' )
			.first()
			.click();
		await page
			.getByRole( 'button', { name: 'Block Inserter', exact: true } )
			.or( page.getByRole( 'button', { name: 'Toggle block inserter' } ) )
			.first()
			.click();
		await page
			.getByPlaceholder( /Search/ )
			.first()
			.fill( 'Highlighted code' );
		await pause( page, 600 );
		await page
			.getByRole( 'option', { name: 'Highlighted code' } )
			.first()
			.click();
		await page
			.getByRole( 'button', { name: 'Close block inserter' } )
			.click();
		const typed = editor.canvas
			.locator( '[data-type="core/code"] code' )
			.first();
		await typed.click();
		await expect( typed ).toBeFocused();
		await pause( page, 600 );

		// Type slowly so the colours appear as the code is written.
		await page.keyboard.type( TYPED_PHP, { delay: 40 } );
		await pause( page );

		// Scroll back so the whole block is in view.
		await editor.canvas
			.locator( '.editor-post-title' )
			.scrollIntoViewIfNeeded();
		// Pick the language from the toolbar.
		await page.mouse.move( 640, 300 );
		await page.mouse.move( 680, 340 );
		await page.getByRole( 'button', { name: 'Code language' } ).click();
		await pause( page, 800 );
		await page
			.getByRole( 'menuitemradio', { name: 'PHP', exact: true } )
			.hover();
		await pause( page, 600 );
		await page
			.getByRole( 'menuitemradio', { name: 'PHP', exact: true } )
			.click();
		await pause( page );

		// Cycle through the colour schemes in the sidebar.
		await openBlockSidebar( page );
		const scheme = page.getByRole( 'combobox', { name: 'Colour scheme' } );
		for ( const value of [ 'light', 'dark', 'system', 'theme' ] ) {
			await scheme.selectOption( value );
			await pause( page );
		}

		// Publish, then scroll over the result.
		await editor.publishPost();
		await pause( page, 500 );
		await page.goto( post.link );
		await expect( page.locator( '.hm-code-token' ).first() ).toBeAttached();
		await pause( page );
		const height = await page.evaluate(
			() => document.documentElement.scrollHeight - window.innerHeight
		);
		const steps = 40;
		for ( let i = 1; i <= steps; i++ ) {
			await page.evaluate(
				( y ) => window.scrollTo( 0, y ),
				( height * i ) / steps
			);
			await page.waitForTimeout( 150 );
		}
		await pause( page );
	} );
} );
