/**
 * Front-end behavior for the post sharing block.
 */
import { __, sprintf } from '@wordpress/i18n';

/**
 * Copy text to the clipboard with a fallback for older browsers.
 *
 * @param {string} text Text to copy.
 */
async function copyToClipboard( text ) {
	if ( navigator.clipboard?.writeText ) {
		await navigator.clipboard.writeText( text );
		return;
	}

	const textarea = document.createElement( 'textarea' );
	textarea.value = text;
	textarea.setAttribute( 'readonly', '' );
	textarea.style.position = 'absolute';
	textarea.style.left = '-9999px';
	document.body.appendChild( textarea );
	textarea.select();
	const copied = document.execCommand( 'copy' );
	document.body.removeChild( textarea );

	if ( ! copied ) {
		throw new Error( 'Unable to copy to clipboard.' );
	}
}

/**
 * Temporarily update the copy button and screen reader status after success.
 *
 * @param {HTMLElement} copyButton  Copy button element.
 * @param {HTMLElement} statusEl    Screen reader status element.
 * @param {string}      copiedLabel Label to display after copy.
 */
function showCopySuccess( copyButton, statusEl, copiedLabel ) {
	const labelEl = copyButton.querySelector(
		'.wp-block-blockparty-post-sharing-button__label'
	);

	if ( ! labelEl ) {
		return;
	}

	const originalLabel = labelEl.textContent;

	labelEl.textContent = copiedLabel;
	copyButton.classList.add( 'is-copied' );
	statusEl.textContent = copiedLabel;
	statusEl.hidden = false;

	window.setTimeout( () => {
		labelEl.textContent = originalLabel;
		copyButton.classList.remove( 'is-copied' );
		statusEl.textContent = '';
		statusEl.hidden = true;
	}, 3000 );
}

/**
 * Show a temporary status message.
 *
 * @param {HTMLElement} statusEl Status element.
 * @param {string}      message  Message to display.
 */
function showStatus( statusEl, message ) {
	statusEl.textContent = message;
	statusEl.hidden = false;

	window.setTimeout( () => {
		statusEl.textContent = '';
		statusEl.hidden = true;
	}, 3000 );
}

/**
 * Whether the Web Share API is available.
 *
 * @return {boolean} True when navigator.share is a function.
 */
function canUseNativeShare() {
	return typeof navigator.share === 'function';
}

/**
 * Parse share networks exposed by PHP on the block wrapper.
 *
 * @param {HTMLElement} block Block wrapper element.
 * @return {Array<{id: string, label: string, url: string}>} Network definitions.
 */
function getShareNetworks( block ) {
	const raw = block.dataset.networks;

	if ( ! raw ) {
		return [];
	}

	try {
		const networks = JSON.parse( raw );

		if ( ! Array.isArray( networks ) ) {
			return [];
		}

		return networks.filter(
			( network ) =>
				network &&
				typeof network.id === 'string' &&
				typeof network.label === 'string' &&
				typeof network.url === 'string' &&
				network.id &&
				network.label &&
				network.url
		);
	} catch {
		return [];
	}
}

/**
 * Ensure the share button is wrapped for absolute tooltip positioning.
 *
 * @param {HTMLElement} shareButton Share button element.
 * @return {HTMLElement} Wrapper element.
 */
function ensureShareWrap( shareButton ) {
	const existing = shareButton.closest(
		'.wp-block-blockparty-post-sharing-button__share-wrap'
	);

	if ( existing ) {
		return existing;
	}

	const wrap = document.createElement( 'div' );
	wrap.className = 'wp-block-blockparty-post-sharing-button__share-wrap';
	shareButton.parentNode.insertBefore( wrap, shareButton );
	wrap.appendChild( shareButton );

	return wrap;
}

/**
 * Create the fallback share tooltip menu.
 *
 * @param {Array<{id: string, label: string, url: string}>} networks Network definitions.
 * @param {Function}                                        onClose  Callback invoked when the menu should close.
 * @return {HTMLElement} Menu element.
 */
function createShareFallbackMenu( networks, onClose ) {
	const menu = document.createElement( 'div' );
	menu.className = 'wp-block-blockparty-post-sharing-button__share-menu';
	menu.setAttribute( 'role', 'menu' );
	menu.setAttribute(
		'aria-label',
		__( 'Share on social networks', 'blockparty-post-sharing' )
	);
	menu.hidden = true;

	const list = document.createElement( 'ul' );
	list.className = 'wp-block-blockparty-post-sharing-button__share-menu-list';

	networks.forEach( ( network ) => {
		const item = document.createElement( 'li' );
		item.className =
			'wp-block-blockparty-post-sharing-button__share-menu-item';
		item.setAttribute( 'role', 'none' );

		const link = document.createElement( 'a' );
		link.className = `wp-block-blockparty-post-sharing-button__share-menu-link is-${ network.id }`;
		link.setAttribute( 'role', 'menuitem' );
		link.href = network.url;
		link.target = '_blank';
		link.rel = 'noopener noreferrer';
		link.setAttribute(
			'aria-label',
			sprintf(
				/* translators: %s: social network name */
				__( 'Share on %s', 'blockparty-post-sharing' ),
				network.label
			)
		);
		link.addEventListener( 'click', () => {
			onClose();
		} );

		const icon = document.createElement( 'span' );
		icon.className =
			'wp-block-blockparty-post-sharing-button__share-menu-icon';
		icon.setAttribute( 'aria-hidden', 'true' );

		const label = document.createElement( 'span' );
		label.className =
			'wp-block-blockparty-post-sharing-button__share-menu-label';
		label.textContent = network.label;

		link.appendChild( icon );
		link.appendChild( label );

		item.appendChild( link );
		list.appendChild( item );
	} );

	menu.appendChild( list );

	return menu;
}

/**
 * Bind fallback share tooltip behavior when Web Share API is unavailable.
 *
 * @param {HTMLElement} shareButton Share button element.
 * @param {HTMLElement} menu        Fallback menu element.
 * @return {Function} Close menu callback.
 */
function bindShareFallback( shareButton, menu ) {
	const closeMenu = () => {
		menu.hidden = true;
		shareButton.setAttribute( 'aria-expanded', 'false' );
	};

	const openMenu = () => {
		menu.hidden = false;
		shareButton.setAttribute( 'aria-expanded', 'true' );
		const firstItem = menu.querySelector( '[role="menuitem"]' );
		firstItem?.focus();
	};

	const toggleMenu = () => {
		if ( menu.hidden ) {
			openMenu();
		} else {
			closeMenu();
		}
	};

	shareButton.setAttribute( 'aria-haspopup', 'menu' );
	shareButton.setAttribute( 'aria-expanded', 'false' );
	shareButton.setAttribute( 'aria-controls', menu.id );

	shareButton.addEventListener( 'click', ( event ) => {
		event.preventDefault();
		event.stopPropagation();
		toggleMenu();
	} );

	document.addEventListener( 'click', ( event ) => {
		if ( menu.hidden ) {
			return;
		}

		if (
			! menu.contains( event.target ) &&
			! shareButton.contains( event.target )
		) {
			closeMenu();
		}
	} );

	document.addEventListener( 'keydown', ( event ) => {
		if ( event.key === 'Escape' && ! menu.hidden ) {
			closeMenu();
			shareButton.focus();
		}
	} );

	return closeMenu;
}

/**
 * Share via the native Web Share API.
 *
 * @param {string}      url      Post URL.
 * @param {string}      title    Post title.
 * @param {HTMLElement} statusEl Status element.
 */
async function shareNatively( url, title, statusEl ) {
	try {
		const shareData = { url };

		if ( title ) {
			shareData.title = title;
		}

		if ( navigator.canShare && ! navigator.canShare( shareData ) ) {
			showStatus(
				statusEl,
				__( 'Unable to share', 'blockparty-post-sharing' )
			);
			return;
		}

		await navigator.share( shareData );
	} catch ( error ) {
		if ( error?.name === 'AbortError' ) {
			return;
		}

		showStatus(
			statusEl,
			__( 'Unable to share', 'blockparty-post-sharing' )
		);
	}
}

/**
 * Initialize a single post sharing block instance.
 *
 * @param {HTMLElement} block Block wrapper element.
 */
function initBlock( block ) {
	const url = block.dataset.url;
	const title = block.dataset.title;
	const copyButton = block.querySelector( '[data-action="copy"]' );
	const status = block.querySelector( '[data-role="status"]' );

	if ( ! url || ! copyButton || ! status ) {
		return;
	}

	const shareButton = block.querySelector( '[data-action="share"]' );
	const copiedLabel =
		block.dataset.copiedLabel ||
		__( 'Link copied', 'blockparty-post-sharing' );

	copyButton.addEventListener( 'click', async () => {
		try {
			await copyToClipboard( url );
			showCopySuccess( copyButton, status, copiedLabel );
		} catch {
			showStatus(
				status,
				__( 'Unable to copy link', 'blockparty-post-sharing' )
			);
		}
	} );

	if ( ! shareButton ) {
		return;
	}

	if ( canUseNativeShare() ) {
		shareButton.addEventListener( 'click', () => {
			shareNatively( url, title, status );
		} );
		return;
	}

	const networks = getShareNetworks( block );

	if ( ! networks.length ) {
		return;
	}

	const wrap = ensureShareWrap( shareButton );
	const menuId = `blockparty-post-sharing-menu-${ Math.random()
		.toString( 36 )
		.slice( 2, 10 ) }`;

	let closeMenu = () => {};
	const menu = createShareFallbackMenu( networks, () => closeMenu() );
	menu.id = menuId;
	wrap.appendChild( menu );
	closeMenu = bindShareFallback( shareButton, menu );
}

document
	.querySelectorAll( '.wp-block-blockparty-post-sharing-button' )
	.forEach( initBlock );
