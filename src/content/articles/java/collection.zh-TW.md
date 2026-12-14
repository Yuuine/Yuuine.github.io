---
translationOf: /Java/collection/
locale: zh-TW
sourceHash: e897f4b6274d562c7c05beb5fa50316f3a40a1048b292d2d96ea95acea293d08
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: ArrayList 原始碼分析
description: 深入分析 Java ArrayList 原始碼實作，了解動態陣列的工作原理、擴容機制及常用操作。
---
## ArrayList 簡介

`ArrayList` 的底層是陣列佇列，相當於動態陣列。與 Java 中的陣列相比，它的容量能動態增長。在新增大量元素前，應用程式可以使用`ensureCapacity`操作來增加 `ArrayList` 實例的容量。這可以減少遞增式再分配的數量。

`ArrayList` 繼承於 `AbstractList` ，實作了 `List`, `RandomAccess`, `Cloneable`, `java.io.Serializable` 這些介面。

```java

public class ArrayList<E> extends AbstractList<E>
        implements List<E>, RandomAccess, Cloneable, java.io.Serializable{

  }
```

- `List` : 表明它是一個列表，支援新增、刪除、查找等操作，並且可以透過下標進行存取。
- `RandomAccess` ：這是一個標誌介面，表明實作這個介面的 `List` 集合是支援 **快速隨機存取** 的。在 `ArrayList` 中，我們即可透過元素的序號快速取得元素物件，這就是快速隨機存取。
- `Cloneable` ：表明它具有複製能力，`ArrayList` 的 `clone()` 方法執行淺拷貝（元素物件本身不被複製）。
- `Serializable` : 表明它可以進行序列化操作，也就是可以將物件轉換為位元組流進行持久化儲存或網路傳輸，非常方便。


### ArrayList 和 Vector 的區別?（了解即可）

- `ArrayList` 是 `List` 的主要實作類，底層使用 `Object[]`儲存，適用於頻繁的查找工作，執行緒不安全 。
- `Vector` 是 `List` 的古老實作類，底層使用`Object[]` 儲存，執行緒安全。

### ArrayList 可以新增 null 值嗎？

`ArrayList` 中可以儲存任何類型的物件，包括 `null` 值。不過，不建議向`ArrayList` 中新增 `null` 值， `null` 值無意義，會讓程式碼難以維護比如忘記做判空處理就會導致空指標異常。

範例程式碼：

```java
ArrayList<String> listOfStrings = new ArrayList<>();
listOfStrings.add(null);
listOfStrings.add("java");
System.out.println(listOfStrings);
```

輸出：

```plain
[null, java]
```

### Arraylist 與 LinkedList 區別?

- **是否保證執行緒安全：** `ArrayList` 和 `LinkedList` 都是不同步的，也就是不保證執行緒安全；
- **底層資料結構：** `ArrayList` 底層使用的是 **`Object` 陣列**；`LinkedList` 底層使用的是 **雙向鏈結串列** 資料結構（JDK1.6 之前為循環鏈結串列，JDK1.7 取消了循環。注意雙向鏈結串列和雙向循環鏈結串列的區別，下面有介紹到！）
- **插入和刪除是否受元素位置的影響：**
    - `ArrayList` 採用陣列儲存，所以插入和刪除元素的時間複雜度受元素位置的影響。 比如：執行`add(E e)`方法的時候， `ArrayList` 會預設在將指定的元素追加到此列表的末尾，這種情況時間複雜度就是 O(1)。但是如果要在指定位置 i 插入和刪除元素的話（`add(int index, E element)`），時間複雜度就為 O(n)。因為在進行上述操作的時候集合中第 i 和第 i 個元素之後的(n-i)個元素都要執行向後位/向前移一位的操作。
    - `LinkedList` 採用鏈結串列儲存，所以在頭尾插入或者刪除元素不受元素位置的影響（`add(E e)`、`addFirst(E e)`、`addLast(E e)`、`removeFirst()`、 `removeLast()`），時間複雜度為 O(1)，如果是要在指定位置 `i` 插入和刪除元素的話（`add(int index, E element)`，`remove(Object o)`,`remove(int index)`）， 時間複雜度為 O(n) ，因為需要先移動到指定位置再插入和刪除。
- **是否支援快速隨機存取：** `LinkedList` 不支援高效的隨機元素存取，而 `ArrayList`（實作了 `RandomAccess` 介面） 支援。快速隨機存取就是透過元素的序號快速取得元素物件(對應於`get(int index)`方法)。
- **記憶體空間佔用：** `ArrayList` 的空間浪費主要體現在在 list 列表的結尾會預留一定的容量空間，而 LinkedList 的空間花費則體現在它的每一個元素都需要消耗比 ArrayList 更多的空間（因為要存放直接後繼和直接前驅以及資料）。

## ArrayList 核心原始碼解讀

這裡以 JDK1.8 為例，分析一下 `ArrayList` 的底層原始碼。

```java
public class ArrayList<E> extends AbstractList<E>
        implements List<E>, RandomAccess, Cloneable, java.io.Serializable {
    private static final long serialVersionUID = 8683452581122892189L;

    /**
     * 預設初始容量大小
     */
    private static final int DEFAULT_CAPACITY = 10;

    /**
     * 空陣列（用於空實例）。
     */
    private static final Object[] EMPTY_ELEMENTDATA = {};

    //用於預設大小空實例的共享空陣列實例。
    //我們把它從EMPTY_ELEMENTDATA陣列中區分出來，以知道在新增第一個元素時容量需要增加多少。
    private static final Object[] DEFAULTCAPACITY_EMPTY_ELEMENTDATA = {};

    /**
     * 儲存ArrayList資料的陣列
     */
    transient Object[] elementData; // non-private to simplify nested class access

    /**
     * ArrayList 所包含的元素個數
     */
    private int size;

    /**
     * 帶初始容量參數的建構子（使用者可以在建立ArrayList物件時自己指定集合的初始大小）
     */
    public ArrayList(int initialCapacity) {
        if (initialCapacity > 0) {
            //如果傳入的參數大於0，建立initialCapacity大小的陣列
            this.elementData = new Object[initialCapacity];
        } else if (initialCapacity == 0) {
            //如果傳入的參數等於0，建立空陣列
            this.elementData = EMPTY_ELEMENTDATA;
        } else {
            //其他情況，拋出例外
            throw new IllegalArgumentException("Illegal Capacity: " +
                    initialCapacity);
        }
    }

    /**
     * 預設無參建構子
     * DEFAULTCAPACITY_EMPTY_ELEMENTDATA 為0.初始化為10，也就是說初始其實是空陣列 當新增第一個元素的時候陣列容量才變成10
     */
    public ArrayList() {
        this.elementData = DEFAULTCAPACITY_EMPTY_ELEMENTDATA;
    }

    /**
     * 建構一個包含指定集合的元素的清單，按照它們由集合的迭代器傳回的順序。
     */
    public ArrayList(Collection<? extends E> c) {
        //將指定集合轉換為陣列
        elementData = c.toArray();
        //如果elementData陣列的長度不為0
        if ((size = elementData.length) != 0) {
            // 如果elementData不是Object類型資料（c.toArray可能傳回的不是Object類型的陣列所以加上下面的敘述用於判斷）
            if (elementData.getClass() != Object[].class)
                //將原來不是Object類型的elementData陣列的內容，賦值給新的Object類型的elementData陣列
                elementData = Arrays.copyOf(elementData, size, Object[].class);
        } else {
            // 其他情況，用空陣列代替
            this.elementData = EMPTY_ELEMENTDATA;
        }
    }

    /**
     * 修改這個ArrayList實例的容量是清單的目前大小。 應用程式可以使用此操作來最小化ArrayList實例的儲存。
     */
    public void trimToSize() {
        modCount++;
        if (size < elementData.length) {
            elementData = (size == 0)
                    ? EMPTY_ELEMENTDATA
                    : Arrays.copyOf(elementData, size);
        }
    }
//下面是ArrayList的擴容機制
//ArrayList的擴容機制提高了效能，如果每次只擴充一個，
//那麼頻繁的插入會導致頻繁的拷貝，降低效能，而ArrayList的擴容機制避免了這種情況。

    /**
     * 如有必要，增加此ArrayList實例的容量，以確保它至少能容納元素的數量
     *
     * @param minCapacity 所需的最小容量
     */
    public void ensureCapacity(int minCapacity) {
        // 如果不是預設空陣列，則 minExpand 的值為 0；
        // 如果是預設空陣列，則 minExpand 的值為 10
        int minExpand = (elementData != DEFAULTCAPACITY_EMPTY_ELEMENTDATA)
                // 如果不是預設元素表，則可以使用任意大小
                ? 0
                // 如果是預設空陣列，它應該已經是預設大小
                : DEFAULT_CAPACITY;

        // 如果最小容量大於已有的最大容量
        if (minCapacity > minExpand) {
            // 根據需要的最小容量，確保容量足夠
            ensureExplicitCapacity(minCapacity);
        }
    }


    // 根據給定的最小容量和當前陣列元素來計算所需容量。
    private static int calculateCapacity(Object[] elementData, int minCapacity) {
        // 如果當前陣列元素為空陣列（初始情況），返回預設容量和最小容量中的較大值作為所需容量
        if (elementData == DEFAULTCAPACITY_EMPTY_ELEMENTDATA) {
            return Math.max(DEFAULT_CAPACITY, minCapacity);
        }
        // 否則直接返回最小容量
        return minCapacity;
    }

    // 確保內部容量達到指定的最小容量。
    private void ensureCapacityInternal(int minCapacity) {
        ensureExplicitCapacity(calculateCapacity(elementData, minCapacity));
    }

    //判斷是否需要擴容
    private void ensureExplicitCapacity(int minCapacity) {
        modCount++;
        // overflow-conscious code
        if (minCapacity - elementData.length > 0)
            //呼叫 grow 方法進行擴容，呼叫此方法代表已經開始擴容了
            grow(minCapacity);
    }

    /**
     * 要分配的最大陣列大小
     */
    private static final int MAX_ARRAY_SIZE = Integer.MAX_VALUE - 8;

    /**
     * ArrayList 擴容的核心方法。
     */
    private void grow(int minCapacity) {
        // oldCapacity 為舊容量，newCapacity 為新容量
        int oldCapacity = elementData.length;
        //將 oldCapacity 右移一位，其效果相當於 oldCapacity /2，
        //我們知道位元運算的速度遠遠快於整除運算，整句運算式的結果就是將新容量更新為舊容量的 1.5 倍，
        int newCapacity = oldCapacity + (oldCapacity >> 1);
        //然後檢查新容量是否大於最小需要容量，若還是小於最小需要容量，那麼就把最小需要容量當作陣列的新容量，
        if (newCapacity - minCapacity < 0)
            newCapacity = minCapacity;
        //再檢查新容量是否超出了 ArrayList 所定義的最大容量，
        //若超出了，則呼叫 hugeCapacity() 來比較 minCapacity 和 MAX_ARRAY_SIZE，
        //如果 minCapacity 大於 MAX_ARRAY_SIZE，則新容量則為 Integer.MAX_VALUE，否則，新容量大小則為 MAX_ARRAY_SIZE。
        if (newCapacity - MAX_ARRAY_SIZE > 0)
            newCapacity = hugeCapacity(minCapacity);
        // minCapacity is usually close to size, so this is a win:
        elementData = Arrays.copyOf(elementData, newCapacity);
    }

    //比較 minCapacity 和 MAX_ARRAY_SIZE
    private static int hugeCapacity(int minCapacity) {
        if (minCapacity < 0) // overflow
            throw new OutOfMemoryError();
        return (minCapacity > MAX_ARRAY_SIZE) ?
                Integer.MAX_VALUE :
                MAX_ARRAY_SIZE;
    }

    /**
     * 返回此列表中的元素數。
     */
    public int size() {
        return size;
    }

    /**
     * 如果此列表不包含元素，則返回 true 。
     */
    public boolean isEmpty() {
        //注意=和==的區別
        return size == 0;
    }

    /**
     * 如果此清單包含指定的元素，則傳回 true。
     */
    public boolean contains(Object o) {
        //indexOf() 方法：傳回此清單中指定元素首次出現的索引，如果此清單不包含此元素，則為 -1
        return indexOf(o) >= 0;
    }

    /**
     * 傳回此清單中指定元素首次出現的索引，如果此清單不包含此元素，則為 -1
     */
    public int indexOf(Object o) {
        if (o == null) {
            for (int i = 0; i < size; i++)
                if (elementData[i] == null)
                    return i;
        } else {
            for (int i = 0; i < size; i++)
                //equals() 方法比較
                if (o.equals(elementData[i]))
                    return i;
        }
        return -1;
    }

    /**
     * 傳回此清單中指定元素最後一次出現的索引，如果此清單不包含元素，則傳回 -1。.
     */
    public int lastIndexOf(Object o) {
        if (o == null) {
            for (int i = size - 1; i >= 0; i--)
                if (elementData[i] == null)
                    return i;
        } else {
            for (int i = size - 1; i >= 0; i--)
                if (o.equals(elementData[i]))
                    return i;
        }
        return -1;
    }

    /**
     * 傳回此 ArrayList 執行個體的淺層複本。（元素本身不會被複製。）
     */
    public Object clone() {
        try {
            ArrayList<?> v = (ArrayList<?>) super.clone();
            //Arrays.copyOf 功能是實作陣列的複製，傳回複製後的陣列。參數是被複製的陣列和複製的長度
            v.elementData = Arrays.copyOf(elementData, size);
            v.modCount = 0;
            return v;
        } catch (CloneNotSupportedException e) {
            // 這不應該發生，因為我們是可以複製的
            throw new InternalError(e);
        }
    }

    /**
     * 以正確的順序（從第一個到最後一個元素）傳回一個包含此清單中所有元素的陣列。
     * 傳回的陣列將是「安全的」，因為該清單不保留對它的參照。
     * （換句話說，這個方法必須配置一個新的陣列）。
     * 因此，呼叫者可以自由地修改傳回的陣列結構。
     * 注意：如果元素是參照型別，修改元素的內容會影響到原清單中的物件。
     * 此方法充當基於陣列和基於集合的 API 之間的橋樑。
     */
    public Object[] toArray() {
        return Arrays.copyOf(elementData, size);
    }

    /**
     * 以正確的順序傳回一個包含此清單中所有元素的陣列（從第一個到最後一個元素）;
     * 傳回的陣列的執行階段型別是指定陣列的執行階段型別。如果清單適合指定的陣列，則傳回其中。
     * 否則，將為指定陣列的執行階段型別和此清單的大小配置一個新陣列。
     * 如果清單適用於指定的陣列，其餘空間（即陣列的清單數量多於此元素），則緊跟在集合結束後的陣列中的元素設定為 null。
     * （這僅在呼叫者知道清單不包含任何空元素的情況下才能確定清單的長度。）
     */
    @SuppressWarnings("unchecked")
    public <T> T[] toArray(T[] a) {
        if (a.length < size)
            // 新建一個執行階段型別的陣列，但是 ArrayList 陣列的內容
            return (T[]) Arrays.copyOf(elementData, size, a.getClass());
        //呼叫 System 提供的 arraycopy() 方法實作陣列之間的複製
        System.arraycopy(elementData, 0, a, 0, size);
        if (a.length > size)
            a[size] = null;
        return a;
    }

    // Positional Access Operations

    @SuppressWarnings("unchecked")
    E elementData(int index) {
        return (E) elementData[index];
    }

    /**
     * 傳回此清單中指定位置的元素。
     */
    public E get(int index) {
        rangeCheck(index);

        return elementData(index);
    }

    /**
     * 用指定的元素取代此清單中指定位置的元素。
     */
    public E set(int index, E element) {
        //對 index 進行界限檢查
        rangeCheck(index);

        E oldValue = elementData(index);
        elementData[index] = element;
        //回傳原來在這個位置的元素
        return oldValue;
    }

    /**
     * 將指定的元素追加到此列表的末尾。
     */
    public boolean add(E e) {
        ensureCapacityInternal(size + 1);  // Increments modCount!!
        //這裡看到 ArrayList 添加元素的實質就相當於為陣列賦值
        elementData[size++] = e;
        return true;
    }

    /**
     * 在此列表中的指定位置插入指定的元素。
     * 先呼叫 rangeCheckForAdd 對 index 進行界限檢查；然後呼叫 ensureCapacityInternal 方法保證 capacity 足夠大；
     * 再將從 index 開始之後的所有成員後移一個位置；將 element 插入 index 位置；最後 size 加 1。
     */
    public void add(int index, E element) {
        rangeCheckForAdd(index);

        ensureCapacityInternal(size + 1);  // Increments modCount!!
        //arraycopy() 這個實作陣列之間複製的方法一定要看一下，下面就用到了 arraycopy() 方法實作陣列自己複製自己
        System.arraycopy(elementData, index, elementData, index + 1,
                size - index);
        elementData[index] = element;
        size++;
    }

    /**
     * 刪除該列表中指定位置的元素。 將任何後續元素移動到左側（從其索引中減去一個元素）。
     */
    public E remove(int index) {
        rangeCheck(index);

        modCount++;
        E oldValue = elementData(index);

        int numMoved = size - index - 1;
        if (numMoved > 0)
            System.arraycopy(elementData, index + 1, elementData, index,
                    numMoved);
        elementData[--size] = null; // clear to let GC do its work
        //從列表中刪除的元素
        return oldValue;
    }

    /**
     * 從列表中刪除指定元素的第一個出現（如果存在）。 如果列表不包含該元素，則它不會更改。
     * 回傳 true，如果此列表包含指定的元素
     */
    public boolean remove(Object o) {
        if (o == null) {
            for (int index = 0; index < size; index++)
                if (elementData[index] == null) {
                    fastRemove(index);
                    return true;
                }
        } else {
            for (int index = 0; index < size; index++)
                if (o.equals(elementData[index])) {
                    fastRemove(index);
                    return true;
                }
        }
        return false;
    }

    /*
     * 該方法為私有的移除方法，跳過了邊界檢查，並且不回傳被移除的值。
     */
    private void fastRemove(int index) {
        modCount++;
        int numMoved = size - index - 1;
        if (numMoved > 0)
            System.arraycopy(elementData, index + 1, elementData, index,
                    numMoved);
        elementData[--size] = null; // 在移除元素後，將該位置的元素設為 null，以便垃圾回收器（GC）能夠回收該元素。
    }

    /**
     * 從列表中刪除所有元素。
     */
    public void clear() {
        modCount++;

        // 把陣列中所有的元素的值設為 null
        for (int i = 0; i < size; i++)
            elementData[i] = null;

        size = 0;
    }

    /**
     * 按指定集合的 Iterator 回傳的順序將指定集合中的所有元素追加到此列表的末尾。
     */
    public boolean addAll(Collection<? extends E> c) {
        Object[] a = c.toArray();
        int numNew = a.length;
        ensureCapacityInternal(size + numNew);  // Increments modCount
        System.arraycopy(a, 0, elementData, size, numNew);
        size += numNew;
        return numNew != 0;
    }

    /**
     * 將指定集合中的所有元素插入到此列表中，從指定的位置開始。
     */
    public boolean addAll(int index, Collection<? extends E> c) {
        rangeCheckForAdd(index);

        Object[] a = c.toArray();
        int numNew = a.length;
        ensureCapacityInternal(size + numNew);  // Increments modCount

        int numMoved = size - index;
        if (numMoved > 0)
            System.arraycopy(elementData, index, elementData, index + numNew,
                    numMoved);

        System.arraycopy(a, 0, elementData, index, numNew);
        size += numNew;
        return numNew != 0;
    }

    /**
     * 從此列表中刪除所有索引為 fromIndex （含）和 toIndex 之間的元素。
     * 將任何後續元素移動到左側（減少其索引）。
     */
    protected void removeRange(int fromIndex, int toIndex) {
        modCount++;
        int numMoved = size - toIndex;
        System.arraycopy(elementData, toIndex, elementData, fromIndex,
                numMoved);

        // clear to let GC do its work
        int newSize = size - (toIndex - fromIndex);
        for (int i = newSize; i < size; i++) {
            elementData[i] = null;
        }
        size = newSize;
    }

    /**
     * 檢查給定的索引是否在範圍內。
     */
    private void rangeCheck(int index) {
        if (index >= size)
            throw new IndexOutOfBoundsException(outOfBoundsMsg(index));
    }

    /**
     * add 和 addAll 使用的 rangeCheck 的一個版本
     */
    private void rangeCheckForAdd(int index) {
        if (index > size || index < 0)
            throw new IndexOutOfBoundsException(outOfBoundsMsg(index));
    }

    /**
     * 回傳 IndexOutOfBoundsException 細節資訊
     */
    private String outOfBoundsMsg(int index) {
        return "Index: " + index + ", Size: " + size;
    }

    /**
     * 從此列表中刪除指定集合中包含的所有元素。
     */
    public boolean removeAll(Collection<?> c) {
        Objects.requireNonNull(c);
        //如果此列表被修改則傳回true
        return batchRemove(c, false);
    }

    /**
     * 僅保留此清單中包含在指定集合中的元素。
     * 換句話說，從此清單中刪除其中不包含在指定集合中的所有元素。
     */
    public boolean retainAll(Collection<?> c) {
        Objects.requireNonNull(c);
        return batchRemove(c, true);
    }


    /**
     * 從清單中的指定位置開始，傳回清單中的元素（按正確順序）的清單迭代器。
     * 指定的索引表示初始呼叫將傳回的第一個元素為next 。 初始呼叫previous將傳回指定索引減1的元素。
     * 傳回的清單迭代器是fail-fast 。
     */
    public ListIterator<E> listIterator(int index) {
        if (index < 0 || index > size)
            throw new IndexOutOfBoundsException("Index: " + index);
        return new ListItr(index);
    }

    /**
     * 傳回清單中的清單迭代器（按適當的順序）。
     * 傳回的清單迭代器是fail-fast 。
     */
    public ListIterator<E> listIterator() {
        return new ListItr(0);
    }

    /**
     * 以正確的順序傳回該清單中的元素的迭代器。
     * 傳回的迭代器是fail-fast 。
     */
    public Iterator<E> iterator() {
        return new Itr();
    }
```

I don't see any Markdown content between the `` and `` tags in your message — the source block appears to be empty.

Could you please paste the Simplified Chinese Markdown you'd like translated? Once you provide it, I'll translate it into Traditional Chinese (Taiwan) while preserving all Markdown syntax, code blocks, URLs, and structure exactly as instructed.

## ArrayList 擴容機制分析

### 先從 ArrayList 的建構子說起

ArrayList 有三種方式來初始化，建構方法原始碼如下（JDK8）：

```java
/**
 * 預設初始容量大小
 */
private static final int DEFAULT_CAPACITY = 10;

private static final Object[] DEFAULTCAPACITY_EMPTY_ELEMENTDATA = {};

/**
 * 預設建構子，使用初始容量10建構一個空清單（無參數建構）
 */
public ArrayList() {
    this.elementData = DEFAULTCAPACITY_EMPTY_ELEMENTDATA;
}

/**
 * 帶初始容量參數的建構子。（使用者自行指定容量）
 */
public ArrayList(int initialCapacity) {
    if (initialCapacity > 0) {//初始容量大於0
        //建立大小為initialCapacity的陣列
        this.elementData = new Object[initialCapacity];
    } else if (initialCapacity == 0) {//初始容量等於0
        //建立空陣列
        this.elementData = EMPTY_ELEMENTDATA;
    } else {//初始容量小於0，拋出例外
        throw new IllegalArgumentException("Illegal Capacity: " + initialCapacity);
    }
}


/**
 *建構包含指定collection元素的清單，這些元素利用該集合的迭代器按順序傳回
 *如果指定的集合為null，throws NullPointerException。
 */
public ArrayList(Collection<? extends E> c) {
    elementData = c.toArray();
    if ((size = elementData.length) != 0) {
        // c.toArray might (incorrectly) not return Object[] (see 6260652)
        if (elementData.getClass() != Object[].class)
            elementData = Arrays.copyOf(elementData, size, Object[].class);
    } else {
        // replace with empty array.
        this.elementData = EMPTY_ELEMENTDATA;
    }
}
```

細心的同學一定會發現：**以無參數建構方法建立 `ArrayList` 時，實際上初始化賦值的是一個空陣列。當真正對陣列進行新增元素操作時，才真正分配容量。即向陣列中新增第一個元素時，陣列容量擴為 10。** 下面在我們分析 `ArrayList` 擴容時會講到這一點內容！

> 補充：JDK6 new 無參建構的 `ArrayList` 物件時，直接建立了長度是 10 的 `Object[]` 陣列 `elementData` 。

### 一步一步分析 ArrayList 擴容機制

這裡以無參建構子建立的 `ArrayList` 為例分析。

#### add 方法

```java
/**
* 將指定的元素追加到此列表的末尾。
*/
public boolean add(E e) {
    // 加入元素之前，先呼叫ensureCapacityInternal方法
    ensureCapacityInternal(size + 1);  // Increments modCount!!
    // 這裡看到 ArrayList 添加元素的實質就相當於為陣列賦值
    elementData[size++] = e;
    return true;
}
```

**注意**：JDK11 移除了 `ensureCapacityInternal()` 和 `ensureExplicitCapacity()` 方法

`ensureCapacityInternal` 方法的原始碼如下：

```java
// 根據給定的最小容量和當前陣列元素來計算所需容量。
private static int calculateCapacity(Object[] elementData, int minCapacity) {
    // 如果當前陣列元素為空陣列（初始情況），返回預設容量和最小容量中的較大值作為所需容量
    if (elementData == DEFAULTCAPACITY_EMPTY_ELEMENTDATA) {
        return Math.max(DEFAULT_CAPACITY, minCapacity);
    }
    // 否則直接返回最小容量
    return minCapacity;
}

// 確保內部容量達到指定的最小容量。
private void ensureCapacityInternal(int minCapacity) {
    ensureExplicitCapacity(calculateCapacity(elementData, minCapacity));
}
```

`ensureCapacityInternal` 方法非常簡單，內部直接呼叫了 `ensureExplicitCapacity` 方法：

```java
//判斷是否需要擴容
private void ensureExplicitCapacity(int minCapacity) {
    modCount++;
    //判斷目前陣列容量是否足以儲存 minCapacity 個元素
    if (minCapacity - elementData.length > 0)
        //呼叫 grow 方法進行擴容
        grow(minCapacity);
}
```

我們來仔細分析一下：

- 當我們要 `add` 進第 1 個元素到 `ArrayList` 時，`elementData.length` 為 0 （因為還是一個空的 list），因為執行了 `ensureCapacityInternal()` 方法 ，所以 `minCapacity` 此時為 10。此時，`minCapacity - elementData.length > 0`成立，所以會進入 `grow(minCapacity)` 方法。
- 當 `add` 第 2 個元素時，`minCapacity` 為 2，此時 `elementData.length`(容量)在新增第一個元素後擴容成 `10` 了。此時，`minCapacity - elementData.length > 0` 不成立，所以不會進入 （執行）`grow(minCapacity)` 方法。
- 新增第 3、4···到第 10 個元素時，依然不會執行 grow 方法，陣列容量都為 10。

直到新增第 11 個元素，`minCapacity`(為 11)比 `elementData.length`（為 10）要大。進入 `grow` 方法進行擴容。

#### grow 方法

```java
/**
 * 要分配的最大陣列大小
 */
private static final int MAX_ARRAY_SIZE = Integer.MAX_VALUE - 8;

/**
 * ArrayList 擴容的核心方法。
 */
private void grow(int minCapacity) {
    // oldCapacity 為舊容量，newCapacity 為新容量
    int oldCapacity = elementData.length;
    // 將 oldCapacity 右移一位，其效果相當於 oldCapacity /2，
    // 我們知道位元運算的速度遠遠快於整除運算，整句運算式的結果就是將新容量更新為舊容量的 1.5 倍，
    int newCapacity = oldCapacity + (oldCapacity >> 1);

    // 然後檢查新容量是否大於最小需要容量，若還是小於最小需要容量，那麼就把最小需要容量當作陣列的新容量，
    if (newCapacity - minCapacity < 0)
        newCapacity = minCapacity;

    // 如果新容量大於 MAX_ARRAY_SIZE，進入(執行) `hugeCapacity()` 方法來比較 minCapacity 和 MAX_ARRAY_SIZE，
    // 如果 minCapacity 大於最大容量，則新容量則為 `Integer.MAX_VALUE`，否則，新容量大小則為 MAX_ARRAY_SIZE 即為 `Integer.MAX_VALUE - 8`。
    if (newCapacity - MAX_ARRAY_SIZE > 0)
        newCapacity = hugeCapacity(minCapacity);

    // minCapacity is usually close to size, so this is a win:
    elementData = Arrays.copyOf(elementData, newCapacity);
}
```

**`int newCapacity = oldCapacity + (oldCapacity >> 1)`,所以 ArrayList 每次擴容之後容量都會變為原來的 1.5 倍左右（oldCapacity 為偶數就是 1.5 倍，否則約為 1.5 倍）！** 奇偶不同，比如：10+10/2 = 15, 33+33/2=49。如果是奇數的話會丟掉小數.

> ">>"（移位運算子）：>>1 右移一位相當於除 2，右移 n 位相當於除以 2 的 n 次方。這裡 oldCapacity 明顯右移了 1 位所以相當於 oldCapacity /2。對於大數據的 2 進制運算,位移運算子比那些普通運算子的運算要快很多,因為程式僅僅移動一下而已,不去計算,這樣提高了效率,節省了資源

**我們再來透過例子探究一下`grow()` 方法：**

- 當 `add` 第 1 個元素時，`oldCapacity` 為 0，經比較後第一個 if 判斷成立，`newCapacity = minCapacity`(為 10)。但是第二個 if 判斷不會成立，即 `newCapacity` 不比 `MAX_ARRAY_SIZE` 大，則不會進入 `hugeCapacity` 方法。陣列容量為 10，`add` 方法中 return true,size 增為 1。
- 當 `add` 第 11 個元素進入 `grow` 方法時，`newCapacity` 為 15，比 `minCapacity`（為 11）大，第一個 if 判斷不成立。新容量沒有大於陣列最大 size，不會進入 `hugeCapacity` 方法。陣列容量擴為 15，add 方法中 return true,size 增為 11。
- 以此類推······

**這裡補充一點比較重要，但是容易被忽視掉的知識點：**

- Java 中的 `length`屬性是真對陣列說的,比如說你宣告了一個陣列,想知道這個陣列的長度則用到了 length 這個屬性.
- Java 中的 `length()` 方法是針對字串說的,如果想看這個字串的長度則用到 `length()` 這個方法.
- Java 中的 `size()` 方法是針對泛型集合說的,如果想看這個泛型有多少個元素,就呼叫此方法來查看!

#### hugeCapacity() 方法

從上面 `grow()` 方法原始碼我們知道：如果新容量大於 `MAX_ARRAY_SIZE`,進入(執行) `hugeCapacity()` 方法來比較 `minCapacity` 和 `MAX_ARRAY_SIZE`，如果 `minCapacity` 大於最大容量，則新容量則為`Integer.MAX_VALUE`，否則，新容量大小則為 `MAX_ARRAY_SIZE` 即為 `Integer.MAX_VALUE - 8`。

```java
private static int hugeCapacity(int minCapacity) {
    if (minCapacity < 0) // overflow
        throw new OutOfMemoryError();
    // 比較 minCapacity 和 MAX_ARRAY_SIZE
    // 若 minCapacity 較大，將 Integer.MAX_VALUE 作為新陣列的大小
    // 若 MAX_ARRAY_SIZE 較大，將 MAX_ARRAY_SIZE 作為新陣列的大小
    // MAX_ARRAY_SIZE = Integer.MAX_VALUE - 8;
    return (minCapacity > MAX_ARRAY_SIZE) ?
        Integer.MAX_VALUE :
        MAX_ARRAY_SIZE;
}
```

### `System.arraycopy()` 和 `Arrays.copyOf()`方法

閱讀原始碼的話，我們就會發現 `ArrayList` 中大量呼叫了這兩個方法。比如：我們上面講的擴容操作以及`add(int index, E element)`、`toArray()` 等方法中都用到了該方法！

#### `System.arraycopy()` 方法

原始碼：

```java
    // 我們發現 arraycopy 是一個 native 方法，接下來我們解釋一下各個參數的具體意義
    /**
    * 複製陣列
    * @param src 來源陣列
    * @param srcPos 來源陣列中的起始位置
    * @param dest 目標陣列
    * @param destPos 目標陣列中的起始位置
    * @param length 要複製的陣列元素數量
    */
    public static native void arraycopy(Object src,  int  srcPos,
                                        Object dest, int destPos,
                                        int length);
```

場景：

```java
    /**
     * 在此列表中的指定位置插入指定的元素。
     *先呼叫 rangeCheckForAdd 對 index 進行界限檢查；然後呼叫 ensureCapacityInternal 方法保證 capacity 足夠大；
     *再將從 index 開始之後的所有成員後移一個位置；將 element 插入 index 位置；最後 size 加 1。
     */
    public void add(int index, E element) {
        rangeCheckForAdd(index);

        ensureCapacityInternal(size + 1);  // Increments modCount!!
        //arraycopy() 方法實作陣列自己複製自己
        //elementData：來源陣列；index：來源陣列中的起始位置；elementData：目標陣列；index + 1：目標陣列中的起始位置；size - index：要複製的陣列元素數量；
        System.arraycopy(elementData, index, elementData, index + 1, size - index);
        elementData[index] = element;
        size++;
    }
```

我們寫一個簡單的方法測試以下：

```java
public class ArraycopyTest {

  public static void main(String[] args) {
    // TODO Auto-generated method stub
    int[] a = new int[10];
    a[0] = 0;
    a[1] = 1;
    a[2] = 2;
    a[3] = 3;
    System.arraycopy(a, 2, a, 3, 3);
    a[2]=99;
    for (int i = 0; i < a.length; i++) {
      System.out.print(a[i] + " ");
    }
  }

}
```

結果：

```plain
0 1 99 2 3 0 0 0 0 0
```

#### `Arrays.copyOf()`方法

原始碼：

```java
    public static int[] copyOf(int[] original, int newLength) {
      // 申請一個新的陣列
        int[] copy = new int[newLength];
  // 呼叫 System.arraycopy，將來源陣列中的資料進行複製，並回傳新的陣列
        System.arraycopy(original, 0, copy, 0,
                         Math.min(original.length, newLength));
        return copy;
    }
```

場景：

```java
   /**
     以正確的順序傳回一個包含此清單中所有元素的陣列（從第一個到最後一個元素）; 傳回的陣列執行時類型是指定陣列的執行時類型。
     */
    public Object[] toArray() {
    //elementData：要複製的陣列；size：要複製的長度
        return Arrays.copyOf(elementData, size);
    }
```

個人覺得使用 `Arrays.copyOf()`方法主要是為了給原有陣列擴容，測試程式碼如下：

```java
public class ArrayscopyOfTest {

  public static void main(String[] args) {
    int[] a = new int[3];
    a[0] = 0;
    a[1] = 1;
    a[2] = 2;
    int[] b = Arrays.copyOf(a, 10);
    System.out.println("b.length"+b.length);
  }
}
```

結果：

```plain
10
```

#### 兩者聯繫和區別

**聯繫：**

看兩者原始碼可以發現 `copyOf()`內部實際呼叫了 `System.arraycopy()` 方法

**區別：**

`arraycopy()` 需要目標陣列，將原陣列複製到你自行定義的陣列裡或者原陣列，而且可以選擇複製的起點和長度以及放入新陣列中的位置 `copyOf()` 是系統自動在內部新建一個陣列，並回傳該陣列。

### `ensureCapacity`方法

`ArrayList` 原始碼中有一個 `ensureCapacity` 方法不知道大家注意到沒有，這個方法 `ArrayList` 內部沒有被呼叫過，所以很顯然是提供給使用者呼叫的，那麼這個方法有什麼作用呢？

```java
    /**
    如有必要，增加此 ArrayList 實例的容量，以確保它至少可以容納由 minimum capacity 參數指定的元素數。
     *
     * @param   minCapacity   所需的最小容量
     */
    public void ensureCapacity(int minCapacity) {
        int minExpand = (elementData != DEFAULTCAPACITY_EMPTY_ELEMENTDATA)
            // any size if not default element table
            ? 0
            // larger than default for default empty table. It's already
            // supposed to be at default size.
            : DEFAULT_CAPACITY;

        if (minCapacity > minExpand) {
            ensureExplicitCapacity(minCapacity);
        }
    }

```

理論上來說，最好在向 `ArrayList` 添加大量元素之前用 `ensureCapacity` 方法，以減少增量重新分配的次數

我們透過下面的程式碼實際測試以下這個方法的效果：

```java
public class EnsureCapacityTest {
  public static void main(String[] args) {
    ArrayList<Object> list = new ArrayList<Object>();
    final int N = 10000000;
    long startTime = System.currentTimeMillis();
    for (int i = 0; i < N; i++) {
      list.add(i);
    }
    long endTime = System.currentTimeMillis();
    System.out.println("使用 ensureCapacity 方法前："+(endTime - startTime));

  }
}
```

執行結果：

```plain
使用ensureCapacity方法前：2158
```

```java
public class EnsureCapacityTest {
    public static void main(String[] args) {
        ArrayList<Object> list = new ArrayList<Object>();
        final int N = 10000000;
        long startTime1 = System.currentTimeMillis();
        list.ensureCapacity(N);
        for (int i = 0; i < N; i++) {
            list.add(i);
        }
        long endTime1 = System.currentTimeMillis();
        System.out.println("使用 ensureCapacity 方法後："+(endTime1 - startTime1));
    }
}
```

執行結果：

```plain
使用ensureCapacity方法後：1773
```

透過執行結果，我們可以看出向 `ArrayList` 添加大量元素之前使用`ensureCapacity` 方法可以提升效能。不過，這個效能差距幾乎可以忽略不計。而且，實際專案根本也不可能往 `ArrayList` 裡面添加這麼多元素。
