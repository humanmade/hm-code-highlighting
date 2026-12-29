const { test, expect } = require( './utils/test' );
const { PHP_SOURCE, codeBlock, codeTexts } = require( './utils/highlighting' );

const LINK = 'https://example.com/';

/**
 * Builds code from plain strings and link parts.
 *
 * @param {Array<string|{href: string, text: string}>} parts Source pieces.
 * @return {{text: string, html: string}} Decoded source and its saved markup.
 */
function buildSource( parts ) {
	const escape = ( s ) =>
		s
			.replace( /&/g, '&amp;' )
			.replace( /</g, '&lt;' )
			.replace( />/g, '&gt;' );
	let text = '';
	let html = '';
	for ( const part of parts ) {
		if ( typeof part === 'string' ) {
			text += part;
			html += escape( part );
		} else {
			text += part.text;
			html += `<a href="${ part.href }">${ escape( part.text ) }</a>`;
		}
	}
	return { text, html };
}

const PHP = buildSource( [
	'<?php\n\t// Entities: & and &amp; and <b>bold</b>\n  $total = 1 < 2 && 3 > 2;\n\n\n',
	{ href: LINK, text: 'greet' },
	"( 'a & b' );\n\t\t  return $total;",
] );
const JS = buildSource( [
	'const sum = [ 1, 2, 3 ].reduce( ( a, n ) => a + n, 0 );\n\n\tconsole.log( "x &amp; y", sum );\n  // done',
] );

const HIGHLIGHTED_CONTENT = [
	codeBlock( PHP.html, { language: 'php' }, true ),
	codeBlock( JS.html, { language: 'auto' }, true ),
].join( '\n\n' );

test.describe( 'Frontend', () => {
	test( 'keeps the code text intact while highlighting it', async ( {
		createPost,
		page,
	} ) => {
		const post = await createPost( {
			title: 'Frontend text integrity',
			content: HIGHLIGHTED_CONTENT,
		} );
		await page.goto( post.link );

		const blocks = page.locator( 'pre.wp-block-code' );
		await expect( blocks ).toHaveCount( 2 );
		await expect(
			blocks.nth( 0 ).locator( 'code[data-hm-highlighted]' )
		).toBeAttached();
		await expect(
			blocks.nth( 1 ).locator( 'code[data-hm-highlighted]' )
		).toBeAttached();

		for ( const block of [ blocks.nth( 0 ), blocks.nth( 1 ) ] ) {
			await expect(
				block.locator( '.hm-code-token' ).first()
			).toBeAttached();
			await expect( block ).toHaveClass( /hm-code-highlighting/ );
		}
		await expect(
			blocks.nth( 0 ).locator( '.hm-code-keyword' ).first()
		).toBeAttached();

		expect( await codeTexts( page ) ).toEqual( [ PHP.text, JS.text ] );

		const link = blocks.nth( 0 ).locator( `code a[href="${ LINK }"]` );
		await expect( link ).toHaveCount( 1 );
		await expect( link ).toHaveText( 'greet' );

		await expect( blocks.nth( 1 ).locator( 'code' ) ).toHaveAttribute(
			'data-hm-detected-language',
			/\S/
		);
		await expect( blocks.nth( 0 ).locator( 'code' ) ).not.toHaveAttribute(
			'data-hm-detected-language',
			/.*/
		);
	} );

	test( 'loads no plugin assets on pages with only plain code', async ( {
		createPost,
		page,
	} ) => {
		const plain = await createPost( {
			title: 'Frontend plain code',
			content: codeBlock( PHP_SOURCE ),
		} );
		const highlighted = await createPost( {
			title: 'Frontend highlighted control',
			content: codeBlock( PHP_SOURCE, { language: 'php' } ),
		} );

		await page.goto( highlighted.link );
		await expect(
			page.locator( 'link#hm-code-highlighting-css' )
		).toHaveCount( 1 );
		await expect(
			page.locator( 'script[src*="hm-code-highlighting"]' )
		).toHaveCount( 1 );

		await page.goto( plain.link );
		await expect( page.locator( 'pre.wp-block-code' ) ).toHaveCount( 1 );
		await expect(
			page.locator( '[id^="hm-code-highlighting"]' )
		).toHaveCount( 0 );
		await expect(
			page.locator(
				'link[href*="hm-code-highlighting"], script[src*="hm-code-highlighting"]'
			)
		).toHaveCount( 0 );
		await expect( page.locator( 'pre.wp-block-code' ) ).not.toHaveClass(
			/hm-code/
		);
	} );

	test( 'leaves the code readable when the script is blocked', async ( {
		createPost,
		page,
	} ) => {
		const post = await createPost( {
			title: 'Frontend script blocked',
			content: HIGHLIGHTED_CONTENT,
		} );
		const blocked = [];
		page.on( 'requestfailed', ( request ) => {
			if ( request.url().includes( '/build/view.js' ) ) {
				blocked.push( request.url() );
			}
		} );
		await page.route( '**/build/view.js*', ( route ) => route.abort() );
		await page.goto( post.link, { waitUntil: 'load' } );

		await expect( page.locator( 'pre.wp-block-code' ) ).toHaveCount( 2 );
		await expect(
			page.locator( 'pre.wp-block-code code' ).first()
		).toBeVisible();
		expect( blocked ).toHaveLength( 1 );
		await expect( page.locator( '.hm-code-token' ) ).toHaveCount( 0 );
		expect( await codeTexts( page ) ).toEqual( [ PHP.text, JS.text ] );
	} );

	test( 'colours keywords from the theme scheme', async ( {
		createPost,
		page,
	} ) => {
		const post = await createPost( {
			title: 'Frontend theme scheme',
			content: codeBlock( PHP_SOURCE, { language: 'php' } ),
		} );
		await page.goto( post.link );

		const keyword = page
			.locator( 'pre.wp-block-code .hm-code-keyword' )
			.first();
		await expect( keyword ).toBeAttached();
		await expect( page.locator( 'pre.wp-block-code' ) ).toHaveClass(
			/hm-code-scheme-theme/
		);

		const colours = await page
			.locator( 'pre.wp-block-code' )
			.evaluate( ( pre ) => {
				const resolve = ( value ) => {
					const probe = document.createElement( 'span' );
					probe.style.color = value;
					pre.append( probe );
					const colour = window.getComputedStyle( probe ).color;
					probe.remove();
					return colour;
				};
				const roles = [
					'keyword',
					'string',
					'number',
					'function',
					'type',
					'attribute',
					'meta',
					'comment',
				];
				return {
					text: window.getComputedStyle( pre.querySelector( 'code' ) )
						.color,
					keyword: window.getComputedStyle(
						pre.querySelector( '.hm-code-keyword' )
					).color,
					auto: Object.fromEntries(
						roles.map( ( role ) => [
							role,
							resolve( `var(--hm-code-auto-${ role })` ),
						] )
					),
				};
			} );

		expect( colours.keyword ).not.toBe( colours.text );
		expect( colours.keyword ).toBe( colours.auto.keyword );
		expect( Object.values( colours.auto ) ).toContain( colours.keyword );
	} );
} );
