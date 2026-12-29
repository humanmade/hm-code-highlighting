const { test, expect } = require( './utils/test' );
const {
	PHP_SOURCE,
	chooseLanguage,
	codeBlock,
	highlightSize,
	openBlockSidebar,
	openEditor,
	openLanguageMenu,
	selectedAttributes,
} = require( './utils/highlighting' );

// Tabs would move focus out of the field, so typed code is indented with spaces.
const TYPED_PHP = PHP_SOURCE.replace( /\t/g, '    ' );

// Creates a post and opens it in the editor.
async function openNewPost( { createPost, page }, content, status, title ) {
	const post = await createPost( { title, content, status } );
	await openEditor( page, post.id );
	return post;
}

test.describe( 'Editor', () => {
	test( 'highlights typed code live and offers language and scheme controls', async ( {
		createPost,
		editor,
		page,
	} ) => {
		await openNewPost(
			{ createPost, page },
			'',
			'draft',
			'Editor live highlight'
		);
		await editor.insertBlock( {
			name: 'core/code',
			attributes: { language: 'auto' },
		} );
		await editor.canvas.locator( '[data-type="core/code"] code' ).click();
		await page.keyboard.type( TYPED_PHP );

		await expect
			.poll( () => highlightSize( editor, 'keyword' ) )
			.toBeGreaterThan( 0 );
		await expect
			.poll( () => highlightSize( editor, 'comment' ) )
			.toBeGreaterThan( 0 );

		await chooseLanguage( page, 'PHP' );
		await expect
			.poll( async () => ( await selectedAttributes( page ) ).language )
			.toBe( 'php' );
		await expect(
			page.getByRole( 'button', { name: 'Code language' } )
		).toHaveText( 'PHP' );

		await openBlockSidebar( page );
		await page
			.getByRole( 'combobox', { name: 'Colour scheme' } )
			.selectOption( 'dark' );
		await expect(
			editor.canvas.locator( '[data-type="core/code"]' )
		).toHaveClass( /hm-code-scheme-dark/ );
		expect( await selectedAttributes( page ) ).toMatchObject( {
			language: 'php',
			highlightScheme: 'dark',
		} );
	} );

	test( 'saves and reloads without validation errors', async ( {
		createPost,
		editor,
		page,
	} ) => {
		await openNewPost(
			{ createPost, page },
			'',
			'draft',
			'Editor save and reload'
		);
		await editor.insertBlock( {
			name: 'core/code',
			attributes: { language: 'auto' },
		} );
		await editor.canvas.locator( '[data-type="core/code"] code' ).click();
		await page.keyboard.type( TYPED_PHP );
		await openBlockSidebar( page );
		await page
			.getByRole( 'combobox', { name: 'Colour scheme' } )
			.selectOption( 'dark' );
		await editor.saveDraft();

		await page.reload();
		await page
			.locator( 'iframe[name="editor-canvas"]' )
			.waitFor( { state: 'attached' } );
		await expect(
			editor.canvas.locator( '[data-type="core/code"]' )
		).toBeVisible();

		const blocks = await editor.getBlocks();
		expect( blocks ).toHaveLength( 1 );
		expect( blocks[ 0 ].name ).toBe( 'core/code' );
		expect(
			await page.evaluate( () =>
				window.wp.data
					.select( 'core/block-editor' )
					.getBlocks()
					.every( ( block ) => block.isValid )
			)
		).toBe( true );
		expect( blocks[ 0 ].attributes ).toMatchObject( {
			language: 'auto',
			highlightScheme: 'dark',
		} );
		await expect(
			editor.canvas.locator( '.block-editor-warning' )
		).toHaveCount( 0 );
		await expect
			.poll( () => highlightSize( editor, 'keyword' ) )
			.toBeGreaterThan( 0 );
	} );

	test( 'removing highlighting returns a plain Code block', async ( {
		createPost,
		editor,
		page,
	} ) => {
		await openNewPost(
			{ createPost, page },
			codeBlock( PHP_SOURCE, {
				language: 'php',
				highlightScheme: 'light',
			} ),
			'publish',
			'Editor remove highlighting'
		);
		await expect
			.poll( () => highlightSize( editor, 'keyword' ) )
			.toBeGreaterThan( 0 );

		await editor.canvas.locator( '[data-type="core/code"] code' ).click();
		await openLanguageMenu( page );
		await page
			.getByRole( 'menuitem', { name: 'Remove highlighting' } )
			.click();

		await expect
			.poll( async () => ( await selectedAttributes( page ) ).language )
			.toBeUndefined();
		const attributes = await selectedAttributes( page );
		expect( attributes.language ).toBeUndefined();
		expect( attributes.highlightScheme ).toBeUndefined();
		await expect(
			page.getByRole( 'button', { name: 'Code language' } )
		).toHaveCount( 0 );
		await expect.poll( () => highlightSize( editor, 'keyword' ) ).toBe( 0 );
		await expect(
			editor.canvas.locator( '[data-type="core/code"]' )
		).not.toHaveClass( /hm-code-scheme/ );
	} );

	test( 'falls back to a rendered preview when the Highlight API is missing', async ( {
		createPost,
		editor,
		page,
	} ) => {
		await page.addInitScript( () => {
			window.hmCodeHighlightingForceFallback = true;
		} );
		await openNewPost(
			{ createPost, page },
			`<!-- wp:paragraph -->\n<p>Intro</p>\n<!-- /wp:paragraph -->\n\n${ codeBlock(
				PHP_SOURCE,
				{ language: 'php' }
			) }`,
			'publish',
			'Editor forced fallback'
		);

		const codeBlockEl = editor.canvas.locator( '[data-type="core/code"]' );
		await expect(
			codeBlockEl.locator( '.hm-code-token' ).first()
		).toBeVisible();
		await expect( codeBlockEl.locator( '[contenteditable]' ) ).toHaveCount(
			0
		);
		await expect.poll( () => highlightSize( editor, 'keyword' ) ).toBe( 0 );

		await codeBlockEl.click();
		await expect(
			editor.canvas.locator(
				'[data-type="core/code"] code[contenteditable="true"]'
			)
		).toBeVisible();
	} );
} );
