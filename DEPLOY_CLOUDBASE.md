# 腾讯云 CloudBase 部署指南

## 第 1 步：开通 CloudBase

1. 打开 https://cloud.tencent.com/product/tcb
2. 点击 **免费开通**（需要实名认证）
3. 创建一个环境（如 `jzgc`），选择 **广州** 地域
4. 记录环境 ID（如 `jzgc-xxx`）

## 第 2 步：安装 CLI（本地电脑）

```bash
npm i -g @cloudbase/cli
tcb login
```

## 第 3 步：部署

```bash
cd 项目目录
tcb framework deploy -e <你的环境ID>
```

首次部署会提示输入环境变量：
- `SUPABASE_URL`：你的 Supabase 项目 URL
- `SUPABASE_KEY`：你的 Supabase service_role key

## 第 4 步：获取访问地址

部署成功后，CloudBase 会提供一个默认域名：
```
https://<环境ID>.service.tcloudbase.com
```

国内可直接访问，无需绑定域名。

## 费用说明

- 云函数：每月 5 万次调用免费
- 静态托管：5GB 存储 + 5GB/月流量免费
- 本系统用量小，基本在免费额度内
