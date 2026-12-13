variable "aws_region" {
  type    = string
  default = "ap-south-1"
}

variable "cluster_name" {
  type    = string
  default = "cloudforge"
}

variable "vpc_cidr" {
  type    = string
  default = "10.20.0.0/16"
}

variable "kubernetes_version" {
  description = "Kubernetes version for EKS"
  type        = string
}

variable "operator_cidr" {
  description = "IP allowed to access the cluster"
  type        = string
}

variable "github_repo" {
  type        = string
  description = "likhit/cloudforge"
}