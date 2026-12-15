<div align="center">
<img src="assets/app.png" width="86" alt="QingSurface">

# QingSurface

Windows 11 桌面收纳与效率工具

[下载 1.3.4](https://github.com/Maihou/QingSurface/releases/download/v1.3.4/QingSurface-1.3.4-Setup-x64.exe) · [在线体验](https://maihou.github.io/QingSurface/) · [版本记录](https://github.com/Maihou/QingSurface/releases) · [反馈](https://github.com/Maihou/QingSurface/issues)
</div>

## 把资料留在下次要用的地方

准备汇报时，把文件放进桌面格子，随手写下讲述思路。将资料关联到汇报日程，到那一天直接从日历找回。

| 桌面日历 | 项目格子 |
| --- | --- |
| ![日历](assets/calendar.png) | ![文件](assets/folder.png) |
| **随手记** | **最近下载** |
| ![随手记](assets/editing.png) | ![下载](assets/quick.png) |

## 安装与校验

Windows 11 x64，安装包自带 .NET 8。安装包未签名，下载后可使用 PowerShell 核验。

~~~powershell
Get-FileHash .\QingSurface-1.3.4-Setup-x64.exe -Algorithm SHA256
~~~

预期值为 `bf5b73cae8afcf68e154d985b0ff3544796080c2caf60880418c01995ca1fce7`。

此仓库用于官网、客户端发布和问题反馈，不包含客户端源码。
