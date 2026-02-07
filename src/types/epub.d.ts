declare module 'react-reader' {
  import { Component, CSSProperties } from 'react'
  import { Rendition, NavItem } from 'epubjs'

  export interface ReactReaderStyle {
    container?: CSSProperties
    readerArea?: CSSProperties
    containerExpanded?: CSSProperties
    titleArea?: CSSProperties
    reader?: CSSProperties
    swipeWrapper?: CSSProperties
    prev?: CSSProperties
    next?: CSSProperties
    arrow?: CSSProperties
    arrowHover?: CSSProperties
    tocBackground?: CSSProperties
    tocArea?: CSSProperties
    tocAreaButton?: CSSProperties
    tocButton?: CSSProperties
    tocButtonExpanded?: CSSProperties
    tocButtonBar?: CSSProperties
    tocButtonBarTop?: CSSProperties
    loadingView?: CSSProperties
  }

  export interface EpubOptions {
    flow?: 'paginated' | 'scrolled'
    manager?: 'default' | 'continuous'
    width?: number | string
    height?: number | string
    spread?: 'none' | 'always' | 'auto'
  }

  export interface ReactReaderProps {
    url: string | ArrayBuffer
    title?: string
    showToc?: boolean
    location?: string | number | null
    locationChanged?: (epubcfi: string) => void
    tocChanged?: (toc: NavItem[]) => void
    epubOptions?: EpubOptions
    epubInitOptions?: object
    getRendition?: (rendition: Rendition) => void
    handleTextSelected?: (cfiRange: string, contents: object) => void
    handleKeyPress?: (e: KeyboardEvent) => void
    readerStyles?: ReactReaderStyle
    swipeable?: boolean
  }

  export class ReactReader extends Component<ReactReaderProps> {}
  export default ReactReader
}

declare module 'epubjs' {
  export interface NavItem {
    id: string
    href: string
    label: string
    subitems?: NavItem[]
    parent?: string
  }

  export interface Rendition {
    themes: {
      fontSize: (size: string) => void
      register: (name: string, styles: object | string) => void
      select: (name: string) => void
      override: (name: string, value: string) => void
    }
    on: (event: string, callback: (...args: any[]) => void) => void
    off: (event: string, callback: (...args: any[]) => void) => void
    display: (target?: string) => Promise<void>
    next: () => Promise<void>
    prev: () => Promise<void>
    annotations: {
      add: (type: string, cfiRange: string, data?: object, cb?: () => void, className?: string, styles?: object) => void
      remove: (cfiRange: string, type: string) => void
    }
  }

  export interface Contents {
    window: Window
    document: Document
  }
}
