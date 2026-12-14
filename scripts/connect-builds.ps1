# Register the existing Worker once, using a build credential already stored by
# Cloudflare. The inputs and output deliberately exclude all credential values.
[CmdletBinding()]
param(
    [string] $BuildTokenName,
    [switch] $Apply
)
$ErrorActionPreference = 'Stop'
$cli = if ($env:OS -eq 'Windows_NT') { 'cf.cmd' } else { 'cf' }
$site = 'https://lunaria.saedgewell.workers.dev'
$build = 'npm run build:production'
$deploy = 'npx wrangler deploy --strict'

function Read-CloudflareData([string[]] $Arguments) {
    $result = & $cli @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Cloudflare command failed: $($Arguments[0..1] -join ' ')" }
    return ($result | ConvertFrom-Json)
}

$workers = Read-CloudflareData @('workers','list','--per-page','100')
$target = @($workers | Where-Object { $_.name -eq 'lunaria' -and $_.subdomain.url -eq $site })
if ($target.Count -ne 1 -or $target[0].id -notmatch '^[a-f0-9]{32}$') {
    throw 'Cannot uniquely identify the production Lunaria Worker in the selected account.'
}
$tag = $target[0].id
$current = & $cli builds workers get $tag 2>&1
if ($LASTEXITCODE -eq 0) {
    $settings = ($current | Where-Object { $_ -is [string] }) | ConvertFrom-Json
    if ($settings.git_repository.provider_type -eq 'github' -and
        $settings.git_repository.repo_id -eq '1496950157' -and
        $settings.git_repository.branch -eq 'main' -and
        $settings.previews_enabled -eq $false -and
        $settings.production_settings.build_command -eq $build -and
        $settings.production_settings.deploy_command -eq $deploy) {
        Write-Output 'Already connected to otomatty/lunaria (main only).'
        return
    }
    throw 'A different build configuration already exists. No changes were made.'
}
if (($current -join ' ') -notmatch '\[12040\]') {
    throw 'Unable to verify existing build settings. No changes were made.'
}

# A placeholder is accepted only for a dry run. Never infer a token from its
# position in the list or use another project’s credential by default.
if ($Apply -and [string]::IsNullOrWhiteSpace($BuildTokenName)) {
    throw 'Specify the name of an authorized Workers Builds token with -BuildTokenName.'
}
$tokenId = '00000000-0000-4000-8000-000000000000'
if ($BuildTokenName) {
    $tokens = Read-CloudflareData @('builds','tokens','list','--per-page','100')
    $selected = @($tokens | Where-Object { $_.build_token_name -ceq $BuildTokenName })
    if ($selected.Count -ne 1 -or !$selected[0].build_token_uuid) {
        throw 'No unique Workers Builds token with this name in this account.'
    }
    $tokenId = $selected[0].build_token_uuid
}

# The API requires default preview commands even with Previews disabled.
# They must never upload a version or deploy to another environment.
$connect = @(
    'builds','workers','create',$tag,
    '--git-repository-provider-type','github',
    '--git-repository-provider-account-id','119780981',
    '--git-repository-provider-account-name','otomatty',
    '--git-repository-repo-id','1496950157',
    '--git-repository-repo-name','lunaria',
    '--git-repository-branch','main',
    '--production-settings-build-command',$build,
    '--production-settings-deploy-command',$deploy,
    '--production-settings-build-token-uuid',$tokenId,
    '--previews-enabled=false',
    '--previews-base-config-build-command','exit 1',
    '--previews-base-config-deploy-command','exit 1',
    '--previews-base-config-build-token-uuid',$tokenId
)
$plan = Read-CloudflareData ($connect + '--dry-run')
if ($plan.method -ne 'POST' -or $plan.body.script_tag -ne $tag -or
    $plan.body.git_repository.branch -ne 'main' -or $plan.body.previews_enabled -ne $false -or
    $plan.body.production_settings.build_command -ne $build -or
    $plan.body.production_settings.deploy_command -ne $deploy) {
    throw 'Unexpected Cloudflare build configuration. No changes were made.'
}
Write-Output "otomatty/lunaria main -> $site"
Write-Output "Build: $build"
Write-Output "Deploy: $deploy"
Write-Output 'Previews disabled.'
if (!$Apply) { Write-Output 'Dry run complete. No changes made.'; return }
if ($tokenId -eq '00000000-0000-4000-8000-000000000000') { throw 'No deployment token selected.' }
$null = Read-CloudflareData $connect
Write-Output 'Workers Builds connection created.'
