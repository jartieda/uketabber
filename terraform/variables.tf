variable "project_id" {
  description = "GCP project ID where resources will be created"
  type        = string
}

variable "region" {
  description = "Region for Cloud Run and Artifact Registry"
  type        = string
  default     = "us-central1"
}

variable "service_name" {
  description = "Name of the Cloud Run service"
  type        = string
  default     = "uketabber"
}

variable "repository_id" {
  description = "Artifact Registry repository name for container images"
  type        = string
  default     = "uketabber-repo"
}

variable "image_tag" {
  description = "Tag of the container image to deploy (e.g. latest, or a git SHA)"
  type        = string
  default     = "latest"
}

variable "min_instances" {
  description = "Minimum number of Cloud Run instances (0 = scales to zero, cheapest option)"
  type        = number
  default     = 0
}

variable "max_instances" {
  description = "Maximum number of Cloud Run instances"
  type        = number
  default     = 2
}

variable "cpu" {
  description = "CPU allocated per container instance"
  type        = string
  default     = "1"
}

variable "memory" {
  description = "Memory allocated per container instance"
  type        = string
  default     = "256Mi"
}

variable "custom_domain" {
  description = "Custom domain to map to the Cloud Run service (e.g. app.example.com). Leave empty to skip domain mapping."
  type        = string
  default     = ""
}

variable "allow_unauthenticated" {
  description = "Whether to allow public (unauthenticated) access to the service"
  type        = bool
  default     = true
}
