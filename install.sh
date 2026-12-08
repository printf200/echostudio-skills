#!/usr/bin/env bash
set -euo pipefail

SKILL_ARG="all"
TARGET="dsh"
BASE_URL="${ECHOSTUDIO_SKILL_BASE_URL:-https://raw.githubusercontent.com/printf200/echostudio-skills/main/dist}"
BASE_URL="${BASE_URL%/}"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --target)
      TARGET="${2:-dsh}"
      shift 2
      ;;
    all|echostudio-douyin-hot|echostudio-novel-studio)
      SKILL_ARG="$1"
      shift
      ;;
    *)
      echo "⚠️  未知参数: $1"
      echo "用法: install.sh [all|echostudio-douyin-hot|echostudio-novel-studio] [--target dsh|claude|project]"
      exit 1
      ;;
  esac
done

case "$TARGET" in
  dsh|deepseek-harness)
    DEST_ROOT="${HOME}/.dsh/skills"
    ;;
  claude|claude-code)
    DEST_ROOT="${HOME}/.claude/skills"
    ;;
  project)
    DEST_ROOT="./.agents/skills"
    ;;
  *)
    echo "⚠️  不支持的 --target: ${TARGET}（可选: dsh | claude | project）"
    exit 1
    ;;
esac

if [[ "$SKILL_ARG" == "all" ]]; then
  SKILLS=("echostudio-douyin-hot" "echostudio-novel-studio")
else
  SKILLS=("$SKILL_ARG")
fi

mkdir -p "$DEST_ROOT"

for slug in "${SKILLS[@]}"; do
  tmp_zip="$(mktemp -t "${slug}.XXXXXX.zip")"
  echo "⬇️  正在安装 EchoStudio Skill: ${slug} ..."
  curl -fsSL "${BASE_URL}/${slug}.zip" -o "$tmp_zip"
  rm -rf "${DEST_ROOT:?}/${slug}"
  unzip -q -o "$tmp_zip" -d "${DEST_ROOT}/${slug}"
  rm -f "$tmp_zip"
  echo "✅ 已安装到 ${DEST_ROOT}/${slug}"
done

echo ""
echo "🎉 安装完成！下一步请在你的 AI 助手中直接说："
echo "   「怎么配置 EchoStudio API Key」"
echo "   助手会自动打开 https://www.echostudio.top/open/connect 完成一键授权，首次连接即赠 200 尝鲜积分！"
