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

/**
 * Gets the WCAG relative luminance of a computed `rgb()` colour.
 *
 * @param {number[]} rgb Red, green and blue from 0 to 255.
 * @return {number} The luminance.
 */
function luminance( rgb ) {
	const [ red, green, blue ] = rgb.map( ( channel ) => {
		const value = channel / 255;
		return value <= 0.03928
			? value / 12.92
			: ( ( value + 0.055 ) / 1.055 ) ** 2.4;
	} );
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/**
 * Gets the WCAG contrast ratio between two computed `rgb()` colours.
 *
 * @param {string} first  A computed colour.
 * @param {string} second A computed colour.
 * @return {number} The contrast ratio.
 */
function contrast( first, second ) {
	const [ light, dark ] = [ first, second ]
		.map( ( colour ) =>
			luminance( colour.match( /\d+/g ).slice( 0, 3 ).map( Number ) )
		)
		.sort( ( a, b ) => b - a );
	return ( light + 0.05 ) / ( dark + 0.05 );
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

	for ( const [ label, withStyles ] of [
		[ 'plain theme', false ],
		[ 'theme.json Code block gradient and text colour', true ],
	] ) {
		test( `leaves the Code block background and text colour alone in the theme scheme with ${ label }`, async ( {
			page,
		} ) => {
			await page.goto(
				withStyles ? withThemeJson( themePost.link ) : themePost.link
			);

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
			if ( withStyles ) {
				expect( themed.image ).toContain( 'linear-gradient' );
				expect( themed.image ).toContain( 'rgb(16, 32, 48)' );
				expect( themed.text ).toBe( 'rgb(250, 250, 250)' );

				const stops = themed.image.match( /rgb\(\d+, \d+, \d+\)/g );
				expect( stops ).toHaveLength( 2 );
				for ( const role of [ 'keyword', 'string', 'function' ] ) {
					const colour = await page
						.locator( 'pre.wp-block-code' )
						.nth( 1 )
						.locator( `.hm-code-${ role }` )
						.first()
						.evaluate(
							( el ) => window.getComputedStyle( el ).color
						);
					for ( const stop of stops ) {
						expect(
							contrast( colour, stop )
						).toBeGreaterThanOrEqual( 4.5 );
					}
				}
			} else {
				expect( themed.image ).toBe( 'none' );
			}
		} );
	}
} );
