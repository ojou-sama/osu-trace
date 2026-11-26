declare global {
	namespace App {
		interface OsuAuthUser {
			id: number;
			username: string;
			avatarUrl: string;
		}

		interface Locals {
			authUser: OsuAuthUser | null;
		}

		interface PageData {
			currentUser: OsuAuthUser | null;
		}
	}
}

export {};
