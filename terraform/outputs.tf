output "service_url" {
  description = "Default *.run.app URL of the deployed service"
  value       = google_cloud_run_v2_service.app.uri
}

output "artifact_registry_repository" {
  description = "Full path of the Artifact Registry repository for pushing images"
  value       = "${var.region}-docker.pkg.dev/${var.project_id}/${var.repository_id}"
}

output "domain_mapping_status" {
  description = "DNS records to configure for the custom domain (only set if custom_domain is provided)"
  value       = var.custom_domain != "" ? google_cloud_run_domain_mapping.custom_domain[0].status : null
}
