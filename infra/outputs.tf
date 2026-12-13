output "vpc_id" {
  value = aws_vpc.main.id
}

output "public_subnet_ids" {
  value = [aws_subnet.public_a.id, aws_subnet.public_b.id]
}

output "private_subnet_ids" {
  value = [aws_subnet.private_a.id, aws_subnet.private_b.id]
}

output "cluster_name" {
  value = aws_eks_cluster.main.name
}
output "oidc_provider_arn" {
  value = aws_iam_openid_connect_provider.eks.arn
}