const base = require( '@playwright/test' );
const {
	Editor,
	RequestUtils,
} = require( '@wordpress/e2e-test-utils-playwright' );

const test = base.test.extend( {
	requestUtils: [
		async ( {}, run, workerInfo ) => {
			const requestUtils = await RequestUtils.setup( {
				baseURL: workerInfo.project.use.baseURL,
				user: { username: 'admin', password: 'password' },
			} );
			await run( requestUtils );
		},
		{ scope: 'worker' },
	],

	editor: async ( { page }, run ) => {
		await run( new Editor( { page } ) );
	},

	// Creates a post from literal block markup through the REST API and deletes it after the test.
	createPost: async ( { requestUtils }, run ) => {
		const ids = [];
		await run(
			async ( {
				title,
				content,
				status = 'publish',
				keepTitle = false,
			} ) => {
				const unique = `${ Date.now() }-${ Math.random()
					.toString( 36 )
					.slice( 2, 8 ) }`;
				const post = await requestUtils.createPost( {
					title: keepTitle ? title : `${ title } ${ unique }`,
					content,
					status,
				} );
				ids.push( post.id );
				return post;
			}
		);
		for ( const id of ids ) {
			await requestUtils.rest( {
				method: 'DELETE',
				path: `/wp/v2/posts/${ id }`,
				params: { force: true },
			} );
		}
	},
} );

module.exports = { test, expect: base.expect };
