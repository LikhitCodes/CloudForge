provider "aws" {
  region  = var.aws_region

  default_tags {
    tags = {
      Project = "cloudforge"
      Owner   = "likhit-admin"
      Expiry  = "2026-12-14"
    }
  }
}