const { test, expect } = require( './utils/test' );
const { PHP_SOURCE, codeBlock } = require( './utils/highlighting' );

// The default dark scheme colour for functions, from src/schemes.json.
const DARK_FUNCTION = 'rgb(127, 180, 245)';

/**
 * Adds the flag that makes the test fixture plugin set theme.json colours.
 *
 * @param {string} link A post URL.
 * @return {string} The URL with the flag.
 */
function withThemeJson( link ) {
	const url = new URL( link );
	url.searchParams.set( 'hmch_theme_json', '1' );
	return url.toString();
}

/**
 * Resolves a CSS colour value to the colour the browser computes for it.
 *
 * @param {import('@playwright/test').Page} page  Page to use.
 * @param {string}                          value A CSS colour or var() reference.
 * @return {Promise<string>} The computed colour.
 */
function resolveColour( page, value ) {
	return page.evaluate( ( colour ) => {
		const probe = document.createElement( 'span' );
		probe.style.color = colour;
		document.body.append( probe );
		const resolved = window.getComputedStyle( probe ).color;
		probe.remove();
		return resolved;
	}, value );
}

/**
 * Gets the computed colour of the first function token in a block.
 *
 * @param {import('@playwright/test').Page} page  Page to use.
 * @param {number}                          index Which Code block, counting from 0.
 * @return {Promise<string>} The computed colour.
 */
async function functionColour( page, index = 0 ) {
	const token = page
		.locator( 'pre.wp-block-code' )
		.nth( index )
		.locator( '.hm-code-function' )
		.first();
	await expect( token ).toBeAttached();
	return token.evaluate( ( el ) => window.getComputedStyle( el ).color );
}

test.describe( 'Colour overrides', () => {
	let post;
	let themePost;

	test.beforeEach( async ( { createPost } ) => {
		post = await createPost( {
			title: 'Overrides dark scheme',
			content: codeBlock(
				PHP_SOURCE,
				{ language: 'php', highlightScheme: 'dark' },
				false
			),
		} );
		themePost = await createPost( {
			title: 'Overrides theme scheme',
			content: [
				codeBlock( PHP_SOURCE ),
				codeBlock( PHP_SOURCE, { language: 'php' } ),
			].join( '\n\n' ),
		} );
	} );

	test( 'uses the built-in colour when nothing overrides it', async ( {
		page,
	} ) => {
		await page.goto( post.link );

		expect( await functionColour( page ) ).toBe( DARK_FUNCTION );
	} );

	test( 'takes a colour from theme.json settings.custom.code', async ( {
		page,
	} ) => {
		await page.goto( withThemeJson( post.link ) );

		const accent = await resolveColour(
			page,
			'var(--wp--preset--color--accent-2)'
		);
		expect( accent ).not.toBe( DARK_FUNCTION );
		expect( await functionColour( page ) ).toBe( accent );
	} );

	test( 'prefers a CSS property over theme.json', async ( { page } ) => {
		await page.goto( withThemeJson( post.link ) );
		await page.addStyleTag( {
			content: ':root{--hm-code-dark-function:rgb(1, 2, 3)}',
		} );

		expect( await functionColour( page ) ).toBe( 'rgb(1, 2, 3)' );
	} );

	test( 'leaves the theme Code block colours alone in the theme scheme', async ( {
		page,
	} ) => {
		await page.goto( themePost.link );

		const [ plain, themed ] = await page
			.locator( 'pre.wp-block-code' )
			.evaluateAll( ( blocks ) =>
				blocks.map( ( block ) => {
					const style = window.getComputedStyle( block );
					return {
						background: style.backgroundColor,
						image: style.backgroundImage,
						text: window.getComputedStyle(
							block.querySelector( 'code' )
						).color,
					};
				} )
			);

		expect( themed ).toEqual( plain );
		expect( themed.image ).toBe( 'none' );
	} );

	test( 'sets the theme scheme background and text from theme.json', async ( {
		page,
	} ) => {
		await page.goto( withThemeJson( themePost.link ) );

		const themed = await page
			.locator( 'pre.wp-block-code.hm-code-scheme-theme' )
			.evaluate( ( block ) => ( {
				image: window.getComputedStyle( block ).backgroundImage,
				text: window.getComputedStyle( block.querySelector( 'code' ) )
					.color,
			} ) );

		expect( themed.image ).toContain( 'rgb(16, 32, 48)' );
		expect( themed.text ).toBe( 'rgb(250, 250, 250)' );
	} );
} );
