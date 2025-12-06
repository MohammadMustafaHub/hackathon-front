<script lang="ts">
	import { Button } from "$lib/components/ui/button";
	import * as Card from "$lib/components/ui/card";
	import * as Avatar from "$lib/components/ui/avatar";
	import * as DropdownMenu from "$lib/components/ui/dropdown-menu";
	import * as Dialog from "$lib/components/ui/dialog";
	import * as Tabs from "$lib/components/ui/tabs";
	import { Separator } from "$lib/components/ui/separator";
	import { Spinner } from "$lib/components/ui/spinner";
	import * as Sheet from "$lib/components/ui/sheet";
	import apiclient from "$lib/data/apiclient";
	import { onDestroy, onMount } from "svelte";
	import { goto } from "$app/navigation";

	// User state
	interface User {
		email: string;
		id: string;
		role: string;
	}
	let user = $state<User | null>(null);
	let isPageLoading = $state(true);

	// Load user on mount
	onMount(async () => {
		try {
			const response = await apiclient.get('/user');
			user = response.data;
		} catch (err: any) {
			goto('/auth/login');
		} finally {
			isPageLoading = false;
		}
	});

	// Upload state
	let isDragging = $state(false);
	let selectedFile = $state<File | null>(null);
	let previewUrl = $state<string | null>(null);
	let historyFileName = $state<string | null>(null); // For displaying filename from history
	let isLoading = $state(false);
	let ocrResult = $state<string | null>(null);
	let error = $state<string | null>(null);

	// History state
	interface HistoryItem {
		processId: string;
		text: string;
		imageUrl: string;
	}

	interface HistoryResponse {
		items: HistoryItem[];
		hasNext: boolean;
	}

	let history = $state<HistoryItem[]>([]);
	let historyPage = $state(1);
	let historyHasNext = $state(false);
	let isHistoryLoading = $state(false);

	let isHistoryOpen = $state(false);

	// Load history from API
	async function loadHistory(page: number = 1) {
		isHistoryLoading = true;
		try {
			const response = await apiclient.get(`/ocr/history?page=${page}`);
			const data: HistoryResponse = response.data;
			history = data.items;
			historyPage = page;
			historyHasNext = data.hasNext;
		} catch (err) {
			console.error('Failed to load history:', err);
		} finally {
			isHistoryLoading = false;
		}
	}

	// Handle pagination
	function goToHistoryPage(page: number) {
		if (page >= 1) {
			loadHistory(page);
		}
	}
	let processId = $state<string | null>(null);
	let pollingInterval: ReturnType<typeof setInterval> | null = null;

	// Poll for OCR result
	async function pollOcrResult(pid: string) {
		try {
			console.log('Polling for processId:', pid);
			const response = await apiclient.get(`/ocr?id=${pid}`);
			
			if (response.status === 200) {
				// Processing complete
				ocrResult = response.data.text;
				if (response.data.imageUrl) {
					previewUrl = response.data.imageUrl;
				}
				stopPolling();
				processId = null;
				isLoading = false;
			}
			// If 202, keep polling (processing still in progress)
		} catch (err) {
			error = "An error occurred while checking the OCR status. Please try again.";
			stopPolling();
			processId = null;
			isLoading = false;
		}
	}

	function startPolling(pid: string) {
		console.log('Starting polling for:', pid);
		stopPolling(); // Clear any existing interval
		
		// Poll immediately
		pollOcrResult(pid);
		
		// Then poll every 2 seconds
		pollingInterval = setInterval(() => {
			if (processId) {
				pollOcrResult(processId);
			} else {
				stopPolling();
			}
		}, 2000);
	}

	function stopPolling() {
		if (pollingInterval) {
			console.log('Stopping polling');
			clearInterval(pollingInterval);
			pollingInterval = null;
		}
	}

	// Cleanup on component destroy
	onDestroy(() => {
		stopPolling();
	});

	// Load history item into current view
	function loadHistoryItem(item: HistoryItem) {
		// Clear any existing blob URL (only if it was created by us)
		if (previewUrl && previewUrl.startsWith('blob:')) {
			URL.revokeObjectURL(previewUrl);
		}
		
		// Set the image preview from history
		previewUrl = item.imageUrl;
		historyFileName = `OCR-${item.processId}`;
		selectedFile = null; // No actual file, just showing from history
		ocrResult = item.text;
		error = null;
		isHistoryOpen = false;
	}

	// Watch for history sheet opening
	$effect(() => {
		if (isHistoryOpen) {
			loadHistory(1);
		}
	});

	// Handle file selection
	function handleFileSelect(event: Event) {
		const input = event.target as HTMLInputElement;
		if (input.files && input.files[0]) {
			processFile(input.files[0]);
		}
	}

	// Handle drag events
	function handleDragOver(event: DragEvent) {
		event.preventDefault();
		isDragging = true;
	}

	function handleDragLeave(event: DragEvent) {
		event.preventDefault();
		isDragging = false;
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		isDragging = false;
		
		if (event.dataTransfer?.files && event.dataTransfer.files[0]) {
			processFile(event.dataTransfer.files[0]);
		}
	}

	// Process the selected file
	function processFile(file: File) {
		// Validate file type
		const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/tiff'];
		if (!validTypes.includes(file.type)) {
			error = "Please select a valid image file (JPG, PNG, GIF, WebP, or TIFF)";
			return;
		}

		// Validate file size (max 10MB)
		if (file.size > 10 * 1024 * 1024) {
			error = "File size must be less than 10MB";
			return;
		}

		error = null;
		selectedFile = file;
		ocrResult = null;

		// Create preview URL
		if (previewUrl) {
			URL.revokeObjectURL(previewUrl);
		}
		previewUrl = URL.createObjectURL(file);
	}

	// Submit for OCR processing
	async function handleSubmit() {
		if (!selectedFile) return;

		isLoading = true;
		error = null;
		ocrResult = null;

		const formData = new FormData();
		formData.append('image', selectedFile);
		apiclient.post('/ocr', formData)
			.then(response => {
				if(response.status === 202){
					// Processing started, start polling
					const pid = response.data.processId;
					processId = pid;
					startPolling(pid);
					// Keep isLoading = true, polling will set it to false when done
				}

				if(response.status === 200){
					// Immediate result
					ocrResult = response.data.text;
					if (response.data.imageUrl) {
						previewUrl = response.data.imageUrl;
					}
					isLoading = false;
				}
			})
			.catch(err => {
				if (err.response?.status === 429) {
					error = "You are being rate limited. Please wait a moment and try again.";
				} else {
					error = "An error occurred while processing the image. Please try again.";
				}
				isLoading = false;
			});
	}

	// Clear selection
	function clearSelection() {
		if (previewUrl && previewUrl.startsWith('blob:')) {
			URL.revokeObjectURL(previewUrl);
		}
		selectedFile = null;
		previewUrl = null;
		historyFileName = null;
		ocrResult = null;
		error = null;
	}

	// Handle logout - TODO: Implement your logout logic
	function handleLogout() {
		localStorage.removeItem('access_token');
		localStorage.removeItem('refresh_token');
		goto('/');
	}

	// Copy result to clipboard
	async function copyToClipboard() {
		if (ocrResult) {
			await navigator.clipboard.writeText(ocrResult);
		}
	}

	// API Key state
	let isApiKeyModalOpen = $state(false);
	let generatedApiKey = $state<string | null>(null);
	let isGeneratingKey = $state(false);
	let apiKeyError = $state<string | null>(null);
	let activeTab = $state('create');
	let tokenName = $state('');

	// Token list state
	interface Token {
		name: string;
	}
	let tokens = $state<Token[]>([]);
	let isLoadingTokens = $state(false);

	// Load tokens list
	async function loadTokens() {
		isLoadingTokens = true;
		try {
			const response = await apiclient.get('/tokens');
			tokens = response.data;
		} catch (err) {
			console.error('Failed to load tokens:', err);
		} finally {
			isLoadingTokens = false;
		}
	}

	// Generate API key
	async function generateApiKey() {
		if (!tokenName.trim()) {
			apiKeyError = 'Please enter a name for your API key.';
			return;
		}
		isGeneratingKey = true;
		apiKeyError = null;
		try {
			const response = await apiclient.post('/tokens', { keyName: tokenName.trim() });
			generatedApiKey = response.data.accessToken;
		} catch (err: any) {
			apiKeyError = 'Failed to generate API key. Please try again.';
		} finally {
			isGeneratingKey = false;
		}
	}

	// Copy API key to clipboard
	async function copyApiKey() {
		if (generatedApiKey) {
			await navigator.clipboard.writeText(generatedApiKey);
		}
	}

	// Reset API key modal state when closed
	function handleApiKeyModalClose(open: boolean) {
		isApiKeyModalOpen = open;
		if (!open) {
			generatedApiKey = null;
			apiKeyError = null;
			activeTab = 'create';
			tokenName = '';
		} else {
			// Load tokens when modal opens
			loadTokens();
		}
	}

	// Handle tab change
	function handleTabChange(value: string) {
		activeTab = value;
		if (value === 'list') {
			loadTokens();
		}
	}
</script>

{#if isPageLoading}
	<!-- Loading State -->
	<div class="min-h-screen bg-gray-50 flex items-center justify-center">
		<div class="flex flex-col items-center gap-4">
			<Spinner class="h-10 w-10 text-primary" />
			<p class="text-gray-600">Loading...</p>
		</div>
	</div>
{:else if user}
<div class="min-h-screen bg-gray-50">
	<!-- Navbar -->
	<nav class="bg-white border-b border-gray-200 sticky top-0 z-50">
		<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
			<div class="flex justify-between h-16 items-center">
				<!-- Logo -->
				<div class="flex items-center gap-2">
					<span class="text-xl sm:text-2xl">📄</span>
					<span class="font-bold text-base sm:text-xl text-gray-900">OCR</span>
				</div>

				<!-- Right side: History + User Menu -->
				<div class="flex items-center gap-2">
					<!-- History Button -->
					<Sheet.Root bind:open={isHistoryOpen}>
						<Sheet.Trigger>
							<Button variant="ghost" size="sm" class="flex items-center gap-2">
								<svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
								</svg>
								<span class="hidden sm:inline">History</span>
							</Button>
						</Sheet.Trigger>
						<Sheet.Content side="right" class="w-full sm:w-[400px] md:w-[540px]">
							<Sheet.Header>
								<Sheet.Title>OCR History</Sheet.Title>
								<Sheet.Description>Your recent OCR extractions</Sheet.Description>
							</Sheet.Header>
							<div class="mt-6 flex flex-col gap-4 overflow-y-auto max-h-[calc(100vh-200px)] pr-2">
								{#if isHistoryLoading}
									<div class="flex items-center justify-center py-12">
										<Spinner class="h-8 w-8 text-primary" />
									</div>
								{:else if history.length === 0}
									<div class="flex flex-col items-center justify-center py-12 text-gray-400">
										<svg class="h-12 w-12 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
											<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
										</svg>
										<p>No history yet</p>
										<p class="text-sm">Your OCR extractions will appear here</p>
									</div>
								{:else}
									{#each history as item}
										<button
											type="button"
											class="w-full text-left p-4 rounded-lg border border-gray-200 hover:border-primary/50 hover:bg-gray-50 transition-colors cursor-pointer"
											onclick={() => loadHistoryItem(item)}
										>
											<div class="flex items-start gap-3">
												<div class="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center shrink-0 overflow-hidden">
													{#if item.imageUrl}
														<img src={item.imageUrl} alt="OCR preview" class="w-full h-full object-cover" />
													{:else}
														<svg class="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
															<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
														</svg>
													{/if}
												</div>
												<div class="flex-1 min-w-0">
													<div class="flex items-center justify-between mb-1">
														<span class="font-medium text-gray-900 truncate">OCR-{item.processId.slice(0, 8)}</span>
													</div>
													<p class="text-sm text-gray-600 line-clamp-2">{item.text}</p>
												</div>
											</div>
										</button>
									{/each}
								{/if}
							</div>
							<!-- Pagination -->
							{#if historyPage > 1 || historyHasNext}
								<div class="flex items-center justify-between pt-4 border-t mt-4">
									<Button 
										variant="outline" 
										size="sm" 
										disabled={historyPage <= 1 || isHistoryLoading}
										onclick={() => goToHistoryPage(historyPage - 1)}
									>
										<svg class="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
											<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
										</svg>
										Previous
									</Button>
									<span class="text-sm text-gray-600">
										Page {historyPage}
									</span>
									<Button 
										variant="outline" 
										size="sm" 
										disabled={!historyHasNext || isHistoryLoading}
										onclick={() => goToHistoryPage(historyPage + 1)}
									>
										Next
										<svg class="h-4 w-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
											<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
										</svg>
									</Button>
								</div>
							{/if}
					</Sheet.Content>
				</Sheet.Root>

				<!-- User Menu -->
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						<Button variant="ghost" class="flex items-center gap-1 sm:gap-3 px-2 sm:px-3">
							<Avatar.Root class="h-8 w-8">
								<Avatar.Fallback class="bg-primary text-primary-foreground text-sm">
									{user.email[0].toUpperCase()}
								</Avatar.Fallback>
							</Avatar.Root>
							<span class="hidden md:inline text-sm font-medium text-gray-900">{user.email}</span>
							<svg class="h-4 w-4 text-gray-500 hidden sm:block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
							</svg>
						</Button>
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end" class="">
						<DropdownMenu.Label>
							<span class="font-medium">{user.email}</span>
						</DropdownMenu.Label>
						<DropdownMenu.Separator />
						<DropdownMenu.Item onclick={() => isApiKeyModalOpen = true}>
							<svg class="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
							</svg>
							API Keys
						</DropdownMenu.Item>
						<DropdownMenu.Item onclick={handleLogout} class="text-red-600 focus:text-red-600">
							<svg class="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
							</svg>
							Logout
						</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
				</div>
			</div>
		</div>
	</nav>

	<!-- Main Content -->
	<main class="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
		<div class="text-center mb-4 sm:mb-8">
			<h1 class="text-xl sm:text-3xl font-bold text-gray-900 mb-1 sm:mb-2">Extract Text from Image</h1>
			<p class="text-sm sm:text-base text-gray-600">Upload an image and let our AI extract the text</p>
		</div>

		<div class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
			<!-- Upload Section -->
			<Card.Root>
				<Card.Header>
					<Card.Title>Upload Image</Card.Title>
					<Card.Description>Drag and drop or click to select an image</Card.Description>
				</Card.Header>
				<Card.Content>
					<!-- Drop Zone -->
					<div
						role="button"
						tabindex="0"
						class="relative border-2 border-dashed rounded-lg p-4 sm:p-8 text-center transition-colors cursor-pointer
							{isDragging ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-primary/50 hover:bg-gray-50'}"
						ondragover={handleDragOver}
						ondragleave={handleDragLeave}
						ondrop={handleDrop}
						onclick={() => document.getElementById('file-input')?.click()}
						onkeydown={(e) => e.key === 'Enter' && document.getElementById('file-input')?.click()}
					>
						<input
							id="file-input"
							type="file"
							accept="image/jpeg,image/png,image/gif,image/webp,image/tiff"
							class="hidden"
							onchange={handleFileSelect}
						/>

						{#if previewUrl}
							<div class="relative inline-block">
								<img src={previewUrl} alt="Preview" class="max-h-48 sm:max-h-64 max-w-full object-contain mx-auto rounded-lg shadow-md" />
								<!-- svelte-ignore a11y_consider_explicit_label -->
								<button
									type="button"
									class="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
									onclick={(e) => { e.stopPropagation(); clearSelection(); }}
								>
									<svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
									</svg>
								</button>
								<p class="mt-3 text-sm text-gray-600">{selectedFile?.name || historyFileName}</p>
							</div>
						{:else}
							<div class="flex flex-col items-center gap-2 sm:gap-4">
								<div class="w-12 h-12 sm:w-16 sm:h-16 bg-gray-100 rounded-full flex items-center justify-center">
									<svg class="h-6 w-6 sm:h-8 sm:w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
									</svg>
								</div>
								<div>
									<p class="text-sm sm:text-base text-gray-700 font-medium">Drop your image here</p>
									<p class="text-xs sm:text-sm text-gray-500 mt-1">or tap to browse</p>
								</div>
								<p class="text-xs text-gray-400 hidden sm:block">Supports: JPG, PNG, GIF, WebP, TIFF (max 10MB)</p>
							</div>
						{/if}
					</div>

					{#if error}
						<div class="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
							{error}
						</div>
					{/if}
				</Card.Content>
				<Card.Footer>
					<Button 
						class="w-full" 
						disabled={!selectedFile || isLoading}
						onclick={handleSubmit}
					>
						{#if isLoading}
							<Spinner class="mr-2" />
							Processing...
						{:else}
							Extract Text
						{/if}
					</Button>
				</Card.Footer>
			</Card.Root>

			<!-- Result Section -->
			<Card.Root>
				<Card.Header>
					<Card.Title>Extracted Text</Card.Title>
					<Card.Description>The OCR result will appear here</Card.Description>
				</Card.Header>
				<Card.Content class="min-h-[300px]">
					{#if isLoading}
						<div class="flex flex-col items-center justify-center h-64 gap-4">
							<Spinner class="h-8 w-8 text-primary" />
							<p class="text-gray-600">Processing your image...</p>
							<p class="text-sm text-gray-400">This may take a few seconds</p>
						</div>
					{:else if ocrResult}
						<div class="relative">
							<div class="bg-gray-50 rounded-lg p-4 min-h-[200px] max-h-[400px] overflow-y-auto">
								<pre class="whitespace-pre-wrap text-sm text-gray-800 font-mono">{ocrResult}</pre>
							</div>
						</div>
					{:else}
						<div class="flex flex-col items-center justify-center h-64 text-gray-400">
							<svg class="h-16 w-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
							</svg>
							<p>Upload an image to see the extracted text</p>
						</div>
					{/if}
				</Card.Content>
				{#if ocrResult}
					<Card.Footer class="flex gap-2">
						<Button variant="outline" class="flex-1" onclick={copyToClipboard}>
							<svg class="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
							</svg>
							Copy Text
						</Button>
						<Button variant="outline" class="flex-1" onclick={clearSelection}>
							<svg class="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
							</svg>
							New Image
						</Button>
					</Card.Footer>
				{/if}
			</Card.Root>
		</div>
	</main>

	<!-- API Key Modal -->
	<Dialog.Root open={isApiKeyModalOpen} onOpenChange={handleApiKeyModalClose}>
		<Dialog.Content class="sm:max-w-md">
			<Dialog.Header>
				<Dialog.Title>API Keys</Dialog.Title>
				<Dialog.Description>
					Manage your API keys to access the OCR service programmatically.
				</Dialog.Description>
			</Dialog.Header>
			<Tabs.Root value={activeTab} onValueChange={handleTabChange} class="mt-4">
				<Tabs.List class="grid w-full grid-cols-2">
					<Tabs.Trigger value="create">Create</Tabs.Trigger>
					<Tabs.Trigger value="list">My Keys</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="create" class="mt-4">
					{#if generatedApiKey}
						<div class="space-y-4">
							<div class="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-sm">
								<strong>Important:</strong> Copy your API key now. You won't be able to see it again!
							</div>
							<div class="flex items-center gap-2">
								<code class="flex-1 p-3 bg-gray-100 rounded-lg text-sm font-mono break-all">
									{generatedApiKey}
								</code>
								<Button variant="outline" size="sm" onclick={copyApiKey}>
									<svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
									</svg>
								</Button>
							</div>
						</div>
					{:else}
						<div class="space-y-4">
							<div class="space-y-2">
								<label for="token-name" class="text-sm font-medium text-gray-700">Key Name</label>
								<input
									id="token-name"
									type="text"
									placeholder="e.g., My App Key"
									bind:value={tokenName}
									class="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
								/>
							</div>
							{#if apiKeyError}
								<div class="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
									{apiKeyError}
								</div>
							{/if}
							<Button onclick={generateApiKey} disabled={isGeneratingKey} class="w-full">
								{#if isGeneratingKey}
									<Spinner class="mr-2 h-4 w-4" />
									Generating...
								{:else}
									<svg class="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
									</svg>
									Generate API Key
								{/if}
							</Button>
						</div>
					{/if}
				</Tabs.Content>
				<Tabs.Content value="list" class="mt-4">
					{#if isLoadingTokens}
						<div class="flex items-center justify-center py-8">
							<Spinner class="h-6 w-6 text-primary" />
						</div>
					{:else if tokens.length === 0}
						<div class="flex flex-col items-center justify-center py-8 text-gray-400">
							<svg class="h-10 w-10 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
							</svg>
							<p class="text-sm">No API keys yet</p>
							<p class="text-xs">Create one in the Create tab</p>
						</div>
					{:else}
						<div class="space-y-2 max-h-[300px] overflow-y-auto">
							{#each tokens as token}
								<div class="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
									<svg class="h-4 w-4 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
									</svg>
									<span class="text-sm font-medium text-gray-700 truncate">{token.name}</span>
								</div>
							{/each}
						</div>
					{/if}
				</Tabs.Content>
			</Tabs.Root>
		</Dialog.Content>
	</Dialog.Root>
</div>
{/if}

<style>
	:global(body) {
		margin: 0;
		padding: 0;
	}
</style>
