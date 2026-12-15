/** 设置弹窗的开合状态；任何页面调 open() 都能把它弹出来 */
export function useSettingsModal() {
  const isOpen = useState('settings:open', () => false)

  return {
    isOpen,
    open: () => {
      isOpen.value = true
    },
  }
}
