'use client'

import * as React from 'react'
import * as TabsPrimitive from '@radix-ui/react-tabs'

import { cn } from '@/lib/utils'

// ============================================================================
// CONTEXT
// Permite passar `variant` e `contextSize` para os childs (List, Trigger)
// ============================================================================

type TabsVariant = 'underline' | 'pill'
type TabsIntent = 'brand' | 'success' | 'gray' | 'dark'
type TabsSize = 'default' | 'sm'

interface TabsContextValue {
  variant: TabsVariant
  intent: TabsIntent
  sizing: TabsSize
}

const TabsContext = React.createContext<TabsContextValue>({
  variant: 'underline',
  intent: 'gray',
  sizing: 'default',
})

// ============================================================================
// TABS ROOT
// ============================================================================

export interface TabsProps
  extends React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root> {
  variant?: TabsVariant
  intent?: TabsIntent
  sizing?: TabsSize
}

const Tabs = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Root>,
  TabsProps
>(
  (
    {
      className,
      variant = 'underline',
      intent = 'gray',
      sizing = 'default',
      ...props
    },
    ref,
  ) => (
    <TabsContext.Provider value={{ variant, intent, sizing }}>
      <TabsPrimitive.Root
        ref={ref}
        className={cn(
          variant === 'pill' && props.orientation === 'vertical'
            ? 'flex flex-row gap-6'
            : '',
          className,
        )}
        {...props}
      />
    </TabsContext.Provider>
  ),
)
Tabs.displayName = TabsPrimitive.Root.displayName

// ============================================================================
// TABS LIST
// ============================================================================

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => {
  const { variant } = React.useContext(TabsContext)

  // The 'vertical' flex arrangement for Pill variant when orientation=vertical is handled by class
  const isVertical = props['aria-orientation'] === 'vertical'

  return (
    <TabsPrimitive.List
      ref={ref}
      className={cn(
        // Variant Underline
        variant === 'underline' &&
          'flex w-full items-center justify-start gap-1 overflow-x-auto overflow-y-hidden',

        // Variant Pill (Segmented Control)
        variant === 'pill' &&
          // O Fluent 2 não tem controle segmentado: a "pílula" vira a TabList
          // de aparência sutil, com o mesmo indicador (26/11/2026)
          'inline-flex items-center justify-center gap-1 text-gray-700',
        variant === 'pill' &&
          isVertical &&
          'flex-col items-stretch h-auto w-auto min-w-[153px]',

        className,
      )}
      {...props}
    />
  )
})
TabsList.displayName = TabsPrimitive.List.displayName

// ============================================================================
// TABS TRIGGER
// ============================================================================

export interface TabsTriggerProps
  extends React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> {
  icon?: React.ReactNode
  badge?: React.ReactNode
}

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  TabsTriggerProps
>(({ className, children, icon, badge, ...props }, ref) => {
  const { variant, intent, sizing } = React.useContext(TabsContext)

  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        // TabList do Fluent 2: texto neutro, a ativa em negrito com o
        // indicador de 3 px na cor da marca sob o texto; o hover mostra o
        // indicador em cinza (26/11/2026). As intenções antigas convergem
        'fluent-tab group inline-flex items-center justify-center gap-2 whitespace-nowrap rounded bg-transparent text-sm font-normal text-gray-700',
        'hover:bg-[color-mix(in_srgb,var(--gray-900)_4%,transparent)] hover:text-gray-900',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-1',
        'disabled:pointer-events-none disabled:opacity-50',
        'data-[state=active]:font-semibold data-[state=active]:text-gray-900',
        // Abas sublinhadas maiores: texto de 16 px e ícone de 20 px ao lado do
        // texto, não em cima (Maicol, 22/12/2026)
        variant === 'underline' &&
          'h-12 px-3 text-base [&_svg]:size-icon-md',
        variant === 'pill' && sizing === 'sm'
          ? 'h-7 px-2.5'
          : variant === 'pill' && 'h-9 px-3',
        className,
      )}
      {...props}
    >
      {props.asChild ? (
        children
      ) : (
        <>
          {/* Icon Slot */}
          {icon && (
            <span
              className={cn(
                'flex-shrink-0 flex items-center justify-center',
                variant === 'underline' ? 'w-5 h-5' : 'w-4 h-4',
                variant === 'underline' &&
                  'opacity-70 group-data-[state=active]:opacity-100', // If an SVG doesn't inherit currentColor use this
              )}
            >
              {icon}
            </span>
          )}

          {/* Text Slot */}
          <span className="inline-flex items-center">{children}</span>

          {/* Badge Slot */}
          {badge && (
            <span
              className={cn(
                'flex items-center justify-center rounded-full text-xs font-semibold px-1.5 transition-colors',

                // Underline Inactive
                variant === 'underline' && 'bg-gray-200 text-gray-800',

                // Underline Active Intended Colors
                variant === 'underline' &&
                  intent === 'success' &&
                  'group-data-[state=active]:bg-brand-25 group-data-[state=active]:text-brand-300',
                variant === 'underline' &&
                  intent === 'dark' &&
                  'group-data-[state=active]:bg-brand-25 group-data-[state=active]:text-brand-300',
                variant === 'underline' &&
                  (intent === 'gray' || intent === 'brand') &&
                  'group-data-[state=active]:bg-brand-50 group-data-[state=active]:text-brand-700',

                // Pill Badge
                variant === 'pill' && 'bg-gray-200 text-gray-700',
                variant === 'pill' &&
                  'group-data-[state=active]:bg-brand-50 group-data-[state=active]:text-brand-700',
              )}
            >
              {badge}
            </span>
          )}
        </>
      )}
    </TabsPrimitive.Trigger>
  )
})
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

// ============================================================================
// TABS CONTENT
// ============================================================================

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      'mt-4 ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:duration-fast',
      className,
    )}
    {...props}
  />
))
TabsContent.displayName = TabsPrimitive.Content.displayName

export { Tabs, TabsList, TabsTrigger, TabsContent }
