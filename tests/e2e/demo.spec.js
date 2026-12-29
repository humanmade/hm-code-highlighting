/**
 * Slow, human-paced walkthrough for the README video. Skipped unless
 * HMCH_VIDEO is set; run it with `HMCH_VIDEO=1 npx playwright test demo`.
 *
 * The test writes `demo-start.json` next to the video. Its `seconds` value is
 * where the walkthrough begins in the recording, after the editor has loaded,
 * and `steps` lists when each step begins, in seconds from the start.
 */
const fs = require( 'fs' );
const { test, expect } = require( './utils/test' );
const {
	codeBlock,
	openBlockSidebar,
	openEditor,
} = require( './utils/highlighting' );

const TYPED_PHP = [
	'<?php',
	'// Greet someone.',
	'function greet( $name ) {',
	'    return "Hello, $name!";',
	'}',
	'',
	"$names = [ 'Ada', 'Grace' ];",
	'echo greet( $names[0] );',
].join( '\n' );

const PHP_SOURCE = TYPED_PHP.replace( /    /g, '\t' );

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

/**
 * Scrolls the front end smoothly, so the movement shows in the video.
 *
 * @param {import('@playwright/test').Page} page     Page to scroll.
 * @param {number}                          top      Scroll position to end at.
 * @param {number}                          duration Time to take in milliseconds.
 */
function scrollSmoothly( page, top, duration = 600 ) {
	return page.evaluate(
		( [ to, ms ] ) =>
			new Promise( ( resolve ) => {
				const from = window.scrollY;
				const began = performance.now();
				const step = ( now ) => {
					const t = Math.min( 1, ( now - began ) / ms );
					const eased =
						t < 0.5 ? 2 * t * t : 1 - Math.pow( -2 * t + 2, 2 ) / 2;
					window.scrollTo( 0, from + ( to - from ) * eased );
					if ( t < 1 ) {
						window.requestAnimationFrame( step );
					} else {
						resolve();
					}
				};
				window.requestAnimationFrame( step );
			} ),
		[ top, duration ]
	);
}

test.use( {
	viewport: { width: 1280, height: 800 },
	video: { mode: 'on', size: { width: 1280, height: 800 } },
	colorScheme: 'dark',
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
	}, testInfo ) => {
		test.setTimeout( 120000 );
		const loadStarted = Date.now();

		// The editor leaves unsaved changes behind, so leaving it asks to confirm.
		page.on( 'dialog', ( dialog ) => dialog.accept() );

		// Both posts exist before the walkthrough starts.
		const showcase = await createPost( {
			title: 'Highlighted code examples',
			keepTitle: true,
			content: [
				'<!-- wp:paragraph -->\n<p>Every block below is a core Code block with a language chosen.</p>\n<!-- /wp:paragraph -->',
				codeBlock( PHP_SOURCE, { language: 'php' } ),
				codeBlock( JS_SOURCE, { language: 'auto' } ),
				codeBlock( CSS_SOURCE, {
					language: 'css',
					highlightScheme: 'dark',
				} ),
				codeBlock( DIFF_SOURCE, { language: 'diff' } ),
			].join( '\n\n' ),
		} );
		const draft = await createPost( {
			title: 'Syntax highlighting',
			keepTitle: true,
			status: 'draft',
			content: '',
		} );

		await openEditor( page, draft.id, true );
		await expect(
			editor.canvas.locator( '.editor-post-title__input' )
		).toHaveText( 'Syntax highlighting' );
		await expect( page.getByRole( 'dialog' ) ).toHaveCount( 0 );
		await pause( page, 500 );

		const seconds = ( Date.now() - loadStarted ) / 1000;
		const steps = {};
		const mark = ( name ) => {
			steps[ name ] = ( Date.now() - loadStarted ) / 1000 - seconds;
		};
		mark( 'start' );
		await pause( page, 500 );
		mark( 'inserter' );

		// Insert the variation from the inserter.
		const inserter = page.getByRole( 'button', {
			name: /Block Inserter|Toggle block inserter/,
			exact: false,
		} );
		await inserter.first().click();
		const search = page.getByPlaceholder( /Search/ ).first();
		await search.pressSequentially( 'Highlighted', { delay: 60 } );
		const option = page
			.getByRole( 'option', { name: 'Highlighted code' } )
			.first();
		await option.hover();
		await pause( page, 1500 );
		await option.click();
		if ( await search.isVisible() ) {
			await page
				.getByRole( 'button', { name: 'Close block inserter' } )
				.click();
		}

		// Type the code once so the colours appear as it grows.
		mark( 'typing' );
		const code = editor.canvas
			.locator( '[data-type="core/code"] code' )
			.first();
		await code.click();
		await expect( code ).toBeFocused();
		await pause( page, 300 );
		await page.keyboard.type( TYPED_PHP, { delay: 35 } );
		await pause( page, 500 );

		// Pick the language from the toolbar.
		mark( 'language' );
		await page.mouse.move( 600, 300 );
		await page.mouse.move( 640, 340 );
		await page.getByRole( 'button', { name: 'Code language' } ).click();
		await pause( page, 1000 );
		const php = page.getByRole( 'menuitemradio', {
			name: 'PHP',
			exact: true,
		} );
		await php.hover();
		await pause( page, 300 );
		await php.click();
		await expect(
			page.getByRole( 'button', { name: 'Code language' } )
		).toHaveText( 'PHP' );
		await pause( page, 500 );

		// Cycle through the colour schemes in the sidebar.
		mark( 'schemes' );
		const scheme = page.getByRole( 'combobox', { name: 'Colour scheme' } );
		if ( ! ( await scheme.isVisible() ) ) {
			await openBlockSidebar( page );
		}
		await expect( scheme ).toBeVisible();
		await pause( page, 400 );
		for ( const value of [ 'dark', 'light', 'system', 'theme' ] ) {
			await scheme.selectOption( value );
			await pause( page, 1200 );
		}

		// Go to the front end, with the admin bar hidden.
		mark( 'front end' );
		await page.addInitScript( () => {
			if ( window.location.pathname.startsWith( '/wp-admin' ) ) {
				return;
			}
			const hide = () => {
				const style = document.createElement( 'style' );
				style.textContent =
					'#wpadminbar{display:none!important}html{margin-top:0!important}';
				document.documentElement.append( style );
			};
			if ( document.documentElement ) {
				hide();
			} else {
				new window.MutationObserver( ( records, observer ) => {
					observer.disconnect();
					hide();
				} ).observe( document, { childList: true } );
			}
		} );
		await page.goto( showcase.link );
		await expect( page.locator( '.hm-code-token' ).first() ).toBeAttached();
		await pause( page, 300 );

		// Scroll to each code block in turn.
		const blocks = page.locator( 'pre.wp-block-code' );
		const count = await blocks.count();
		expect( count ).toBe( 4 );
		for ( let i = 0; i < count; i++ ) {
			const top = await blocks
				.nth( i )
				.evaluate(
					( el ) => el.getBoundingClientRect().top + window.scrollY
				);
			await scrollSmoothly( page, Math.max( 0, top - 140 ) );
			await pause( page, 1500 );
		}
		mark( 'end' );
		fs.writeFileSync(
			testInfo.outputPath( 'demo-start.json' ),
			JSON.stringify( { seconds, steps }, null, '\t' )
		);
	} );
} );
