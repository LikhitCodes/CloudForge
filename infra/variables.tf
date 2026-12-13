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