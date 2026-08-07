<?php

namespace Blockparty\PostSharing;

class ShareNetworks {

	/**
	 * Get social networks for the share fallback menu.
	 *
	 * @param string $url     Post permalink.
	 * @param string $title   Post title.
	 * @param int    $post_id Post ID.
	 *
	 * @return array<int, array{id: string, label: string, url: string}>
	 */
	public static function get_networks( string $url, string $title = '', int $post_id = 0 ): array {
		$encoded_url   = rawurlencode( $url );
		$encoded_title = rawurlencode( $title );
		$encoded_text  = rawurlencode( '' !== $title ? $title . ' ' . $url : $url );

		$networks = [
			[
				'id'    => 'facebook',
				'label' => 'Facebook',
				'url'   => 'https://www.facebook.com/sharer/sharer.php?u=' . $encoded_url,
			],
			[
				'id'    => 'x',
				'label' => 'X',
				'url'   => 'https://x.com/intent/post?url=' . $encoded_url . '&text=' . $encoded_title,
			],
			[
				'id'    => 'bluesky',
				'label' => 'Bluesky',
				'url'   => 'https://bsky.app/intent/compose?text=' . $encoded_text,
			],
			[
				'id'    => 'linkedin',
				'label' => 'LinkedIn',
				'url'   => 'https://www.linkedin.com/sharing/share-offsite/?url=' . $encoded_url,
			],
			[
				'id'    => 'whatsapp',
				'label' => 'WhatsApp',
				'url'   => 'https://api.whatsapp.com/send?text=' . $encoded_text,
			],
		];

		/**
		 * Filter social networks used in the share fallback menu.
		 *
		 * Each network should provide:
		 * - id (string): Network slug used as a CSS modifier.
		 * - label (string): Visible network name.
		 * - url (string): Absolute share URL for the current post.
		 *
		 * @param array  $networks Social network definitions.
		 * @param string $url      Post permalink.
		 * @param string $title    Post title.
		 * @param int    $post_id  Post ID.
		 */
		$networks = apply_filters(
			'blockparty_post_sharing_networks',
			$networks,
			$url,
			$title,
			$post_id
		);

		if ( ! is_array( $networks ) ) {
			return [];
		}

		return array_values(
			array_filter(
				array_map( [ self::class, 'sanitize_network' ], $networks )
			)
		);
	}

	/**
	 * Sanitize a single network definition.
	 *
	 * @param mixed $network Network definition.
	 *
	 * @return array{id: string, label: string, url: string}|null
	 */
	private static function sanitize_network( $network ): ?array {
		if ( ! is_array( $network ) ) {
			return null;
		}

		$id    = isset( $network['id'] ) ? sanitize_key( (string) $network['id'] ) : '';
		$label = isset( $network['label'] ) ? sanitize_text_field( (string) $network['label'] ) : '';
		$url   = isset( $network['url'] ) ? esc_url_raw( (string) $network['url'] ) : '';

		if ( '' === $id || '' === $label || '' === $url ) {
			return null;
		}

		return [
			'id'    => $id,
			'label' => $label,
			'url'   => $url,
		];
	}
}
