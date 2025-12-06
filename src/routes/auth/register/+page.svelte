<script lang="ts">
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
    import apiclient from '$lib/data/apiclient';
	import { goto } from '$app/navigation';


	let email = '';
	let password = '';
	let confirmPassword = '';
	let isLoading = false;
	let errorMessage = '';

	function validatePassword(pwd: string): string | null {
		if (pwd.length < 8) {
			return 'Password must be at least 8 characters long.';
		}
		if (!/[A-Z]/.test(pwd)) {
			return 'Password must contain at least one uppercase letter.';
		}
		if (!/[a-z]/.test(pwd)) {
			return 'Password must contain at least one lowercase letter.';
		}
		if (!/[0-9]/.test(pwd)) {
			return 'Password must contain at least one digit.';
		}
		if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd)) {
			return 'Password must contain at least one special character.';
		}
		return null;
	}

	async function handleSubmit() {
		errorMessage = '';

		const passwordError = validatePassword(password);
		if (passwordError) {
			errorMessage = passwordError;
			return;
		}

		if (password !== confirmPassword) {
			errorMessage = 'Passwords do not match.';
			return;
		}

		isLoading = true;
		try {
			// Add your registration logic here
			const res = await apiclient.post('/auth/register', { email, password });
            
            localStorage.setItem('access_token', res.data.accessToken);
            // localStorage.setItem('refresh_token', res.data.refreshToken);

			goto('/dashboard');
            
        } catch (error: any) {
			console.error('Registration error:', error);
			if (error.response?.data?.propertyName === 'Email') {
				errorMessage = 'This email is already registered. Please use a different email or sign in.';
			} else {
				errorMessage = 'Registration failed. Please try again.';
			}
		} finally {
			isLoading = false;
		}
	}
</script>

<div class="flex flex-col space-y-6">
	<div class="text-center">
		<h1 class="text-3xl font-bold text-gray-900">Create Account</h1>
		<p class="mt-2 text-sm text-gray-600">Join us today and get started</p>
	</div>

	<Card class="w-full">
		<CardHeader class="space-y-1">
			<CardTitle class="text-2xl font-semibold text-center">Register</CardTitle>
			<CardDescription class="text-center">
				Enter your email and password to create your account
			</CardDescription>
		</CardHeader>
		<CardContent>
			{#if errorMessage}
				<div class="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-red-600 text-sm">
					{errorMessage}
				</div>
			{/if}
			<form on:submit|preventDefault={handleSubmit} class="space-y-4">
				<div class="space-y-2">
					<Label for="email">Email</Label>
					<Input
						id="email"
						type="email"
						placeholder="Enter your email"
						bind:value={email}
						required
						class="w-full"
					/>
				</div>
				<div class="space-y-2">
					<Label for="password">Password</Label>
					<Input
						id="password"
						type="password"
						placeholder="Enter your password"
						bind:value={password}
						required
						class="w-full"
					/>
				</div>
				<div class="space-y-2">
					<Label for="confirm-password">Confirm Password</Label>
					<Input
						id="confirm-password"
						type="password"
						placeholder="Confirm your password"
						bind:value={confirmPassword}
						required
						class="w-full"
					/>
				</div>
				<Button
					type="submit"
					class="w-full"
					disabled={isLoading || !email || !password || !confirmPassword}
				>
					{isLoading ? 'Creating Account...' : 'Create Account'}
				</Button>
			</form>
			<div class="mt-6 text-center">
				<p class="text-sm text-gray-600">
					Already have an account?
					<a href="/auth/login" class="font-medium text-blue-600 hover:text-blue-500">
						Sign in
					</a>
				</p>
			</div>
		</CardContent>
	</Card>
</div>