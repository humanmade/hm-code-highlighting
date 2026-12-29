const { test, expect } = require( './utils/test' );
const {
	PHP_SOURCE,
	chooseLanguage,
	codeBlock,
	highlightRanges,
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
			.poll(
				async () => ( await highlightRanges( editor, 'keyword' ) ).texts
			)
			.toEqual(
				expect.arrayContaining( [ 'function', 'return', 'echo' ] )
			);
		await expect
			.poll(
				async () => ( await highlightRanges( editor, 'comment' ) ).texts
			)
			.toContain( '// Greet someone by name.' );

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
			.poll(
				async () => ( await highlightRanges( editor, 'keyword' ) ).texts
			)
			.toEqual(
				expect.arrayContaining( [ 'function', 'return', 'echo' ] )
			);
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
			.poll(
				async () => ( await highlightRanges( editor, 'keyword' ) ).texts
			)
			.toEqual(
				expect.arrayContaining( [ 'function', 'return', 'echo' ] )
			);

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

	test( 'keeps every highlight when a block is moved', async ( {
		createPost,
		editor,
		page,
	} ) => {
		await openNewPost(
			{ createPost, page },
			[
				codeBlock( PHP_SOURCE, { language: 'php' } ),
				codeBlock( '<?php\nclass Box {\n\tpublic $size = 3;\n}', {
					language: 'php',
				} ),
			].join( '\n\n' ),
			'publish',
			'Editor move block'
		);
		const first = editor.canvas
			.locator( '[data-type="core/code"]' )
			.first();

		await expect
			.poll(
				async () =>
					( await highlightRanges( editor, 'keyword' ) ).perBlock
			)
			.toEqual( [
				expect.arrayContaining( [ 'function', 'return', 'echo' ] ),
				expect.arrayContaining( [ 'class', 'public' ] ),
			] );
		const before = await highlightRanges( editor, 'keyword' );

		await first.locator( 'code' ).click();
		await page.mouse.move( 600, 300 );
		await page.mouse.move( 640, 340 );
		await page.getByRole( 'button', { name: 'Move down' } ).click();

		await expect(
			editor.canvas.locator( '[data-type="core/code"]' ).last()
		).toContainText( 'function greet' );
		await expect
			.poll(
				async () =>
					( await highlightRanges( editor, 'keyword' ) ).perBlock
			)
			.toEqual( [ before.perBlock[ 1 ], before.perBlock[ 0 ] ] );
		const after = await highlightRanges( editor, 'keyword' );
		expect( after.collapsed ).toBe( 0 );
		expect( after.texts ).toHaveLength( before.texts.length );
		expect( after.texts.every( ( text ) => text.length > 0 ) ).toBe( true );
	} );

	test( 'keeps every highlight when a Group containing a Code block is moved', async ( {
		createPost,
		editor,
		page,
	} ) => {
		await openNewPost(
			{ createPost, page },
			[
				'<!-- wp:group -->',
				'<div class="wp-block-group">',
				codeBlock( PHP_SOURCE, { language: 'php' } ),
				'</div>',
				'<!-- /wp:group -->',
				'<!-- wp:paragraph -->\n<p>After the group</p>\n<!-- /wp:paragraph -->',
			].join( '\n' ),
			'publish',
			'Editor move group'
		);

		await expect
			.poll(
				async () =>
					( await highlightRanges( editor, 'keyword' ) ).perBlock
			)
			.toEqual( [
				expect.arrayContaining( [ 'function', 'return', 'echo' ] ),
			] );
		const before = await highlightRanges( editor, 'keyword' );

		await editor.canvas.getByText( 'After the group' ).click();
		await page.mouse.move( 600, 300 );
		await page.mouse.move( 640, 340 );
		await page.getByRole( 'button', { name: 'Move up' } ).click();

		await expect(
			editor.canvas.locator( '[data-type="core/paragraph"]' )
		).toHaveCount( 1 );
		await expect
			.poll( async () =>
				editor.canvas
					.locator( '[data-type="core/group"]' )
					.evaluate(
						( group ) =>
							group.previousElementSibling?.dataset.type ===
							'core/paragraph'
					)
			)
			.toBe( true );
		await expect
			.poll(
				async () =>
					( await highlightRanges( editor, 'keyword' ) ).collapsed
			)
			.toBe( 0 );
		const after = await highlightRanges( editor, 'keyword' );
		expect( after.perBlock ).toEqual( before.perBlock );
		expect( after.texts ).toEqual( before.texts );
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
