---
translationOf: /Java/collection/
locale: en
sourceHash: e897f4b6274d562c7c05beb5fa50316f3a40a1048b292d2d96ea95acea293d08
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: ArrayList Source Code Analysis
description: >-
  An in-depth analysis of the Java ArrayList source code implementation,
  covering how the dynamic array works, its resizing mechanism, and common
  operations.
---
## Introduction to ArrayList

The underlying data structure of `ArrayList` is an array queue, which is equivalent to a dynamic array. Compared with arrays in Java, its capacity can grow dynamically. Before adding a large number of elements, an application can use the `ensureCapacity` operation to increase the capacity of an `ArrayList` instance. This can reduce the number of incremental reallocations.

`ArrayList` inherits from `AbstractList` and implements the interfaces `List`, `RandomAccess`, `Cloneable`, and `java.io.Serializable`.

```java

public class ArrayList<E> extends AbstractList<E>
        implements List<E>, RandomAccess, Cloneable, java.io.Serializable{

  }
```

- `List` : Indicates that it is a list that supports operations such as adding, removing, and searching, and whose elements can be accessed by index.
- `RandomAccess` : This is a marker interface indicating that the `List` collection implementing this interface supports **fast random access**. In `ArrayList`, we can quickly obtain an element object by its index, which is fast random access.
- `Cloneable` : Indicates that it has cloning capability; the `clone()` method of `ArrayList` performs a shallow copy (the element objects themselves are not copied).
- `Serializable` : Indicates that it can be serialized, that is, objects can be converted into byte streams for persistent storage or network transmission, which is very convenient.


### What is the difference between ArrayList and Vector? (Just for understanding)

- `ArrayList` is the main implementation class of `List`, uses `Object[]` for storage at the bottom layer, is suitable for frequent search operations, and is not thread-safe.
- `Vector` is an old implementation class of `List`, uses `Object[]` for storage at the bottom layer, and is thread-safe.

### Can ArrayList add null values?

`ArrayList` can store objects of any type, including `null` values. However, it is not recommended to add `null` values to `ArrayList`; `null` values are meaningless and make the code difficult to maintain. For example, forgetting to perform a null check will cause a NullPointerException.

Example code:

```java
ArrayList<String> listOfStrings = new ArrayList<>();
listOfStrings.add(null);
listOfStrings.add("java");
System.out.println(listOfStrings);
```

Output:

```plain
[null, java]
```

### What is the difference between ArrayList and LinkedList?

- **Whether thread safety is guaranteed:** `ArrayList` and `LinkedList` are both unsynchronized, that is, they do not guarantee thread safety.
- **Underlying data structure:** `ArrayList` uses an **`Object` array** at the bottom layer; `LinkedList` uses a **doubly linked list** data structure at the bottom layer (before JDK1.6 it was a circular linked list, and JDK1.7 removed the circularity. Note the difference between a doubly linked list and a doubly circular linked list, which is introduced below!).
- **Whether insertion and deletion are affected by element position:**
    - `ArrayList` uses array storage, so the time complexity of inserting and deleting elements is affected by element position. For example: when executing the `add(E e)` method, `ArrayList` appends the specified element to the end of this list by default, and in this case the time complexity is O(1). However, if an element is to be inserted or deleted at a specified position i (`add(int index, E element)`), the time complexity is O(n). This is because when performing the above operations, the i-th element and the (n-i) elements after it in the collection all need to be shifted one position backward/forward.
    - `LinkedList` uses linked list storage, so inserting or deleting elements at the head or tail is not affected by element position (`add(E e)`, `addFirst(E e)`, `addLast(E e)`, `removeFirst()`, `removeLast()`), and the time complexity is O(1). If elements are to be inserted or deleted at a specified position `i` (`add(int index, E element)`, `remove(Object o)`, `remove(int index)`), the time complexity is O(n), because it is necessary to first move to the specified position before inserting or deleting.
- **Whether fast random access is supported:** `LinkedList` does not support efficient random element access, while `ArrayList` (which implements the `RandomAccess` interface) does. Fast random access means quickly obtaining an element object by its index (corresponding to the `get(int index)` method).
- **Memory space usage:** The space waste of `ArrayList` is mainly reflected in reserving a certain amount of capacity space at the end of the list, while the space cost of LinkedList is reflected in the fact that each of its elements consumes more space than ArrayList (because it needs to store the direct successor, direct predecessor, and data).

## ArrayList Core Source Code Walkthrough

Here, using JDK 1.8 as an example, let's analyze the underlying source code of `ArrayList`.

```java
public class ArrayList<E> extends AbstractList<E>
        implements List<E>, RandomAccess, Cloneable, java.io.Serializable {
    private static final long serialVersionUID = 8683452581122892189L;

    /**
     * Default initial capacity size
     */
    private static final int DEFAULT_CAPACITY = 10;

    /**
     * Empty array (for empty instances).
     */
    private static final Object[] EMPTY_ELEMENTDATA = {};

    //Shared empty array instance used for default-sized empty instances.
    //We distinguish it from the EMPTY_ELEMENTDATA array to know how much capacity needs to be increased when adding the first element.
    private static final Object[] DEFAULTCAPACITY_EMPTY_ELEMENTDATA = {};

    /**
     * Array that stores ArrayList data
     */
    transient Object[] elementData; // non-private to simplify nested class access

    /**
     * Number of elements contained in ArrayList
     */
    private int size;

    /**
     * Constructor with an initial capacity parameter (users can specify the initial size of the collection when creating an ArrayList object)
     */
    public ArrayList(int initialCapacity) {
        if (initialCapacity > 0) {
            //If the passed parameter is greater than 0, create an array of size initialCapacity
            this.elementData = new Object[initialCapacity];
        } else if (initialCapacity == 0) {
            //If the passed parameter equals 0, create an empty array
            this.elementData = EMPTY_ELEMENTDATA;
        } else {
            //Otherwise, throw an exception
            throw new IllegalArgumentException("Illegal Capacity: " +
                    initialCapacity);
        }
    }

    /**
     * Default no-argument constructor
     * DEFAULTCAPACITY_EMPTY_ELEMENTDATA is 0. Initialized to 10, which means it is actually an empty array initially; the array capacity only becomes 10 when the first element is added
     */
    public ArrayList() {
        this.elementData = DEFAULTCAPACITY_EMPTY_ELEMENTDATA;
    }

    /**
     * Construct a list containing the elements of the specified collection, in the order they are returned by the collection's iterator.
     */
    public ArrayList(Collection<? extends E> c) {
        //Convert the specified collection to an array
        elementData = c.toArray();
        //If the length of the elementData array is not 0
        if ((size = elementData.length) != 0) {
            // If elementData is not Object-type data (c.toArray may not return an Object-type array, so the following statement is added for judgment)
            if (elementData.getClass() != Object[].class)
                //Assign the contents of the original non-Object-type elementData array to the new Object-type elementData array
                elementData = Arrays.copyOf(elementData, size, Object[].class);
        } else {
            // Otherwise, replace it with an empty array
            this.elementData = EMPTY_ELEMENTDATA;
        }
    }

    /**
     * Modify the capacity of this ArrayList instance to be the current size of the list. Applications can use this operation to minimize the storage of the ArrayList instance.
     */
    public void trimToSize() {
        modCount++;
        if (size < elementData.length) {
            elementData = (size == 0)
                    ? EMPTY_ELEMENTDATA
                    : Arrays.copyOf(elementData, size);
        }
    }
//The following is the expansion mechanism of ArrayList
//The expansion mechanism of ArrayList improves performance; if only one element is expanded each time,
//then frequent insertions will cause frequent copying and reduce performance, while the expansion mechanism of ArrayList avoids this situation.

    /**
     * If necessary, increase the capacity of this ArrayList instance to ensure that it can hold at least the number of elements
     *
     * @param minCapacity the minimum required capacity
     */
    public void ensureCapacity(int minCapacity) {
        // If it is not the default empty array, then the value of minExpand is 0;
        // If it is the default empty array, then the value of minExpand is 10
        int minExpand = (elementData != DEFAULTCAPACITY_EMPTY_ELEMENTDATA)
                // If it is not the default element table, any size can be used
                ? 0
                // If it is the default empty array, it should already be the default size
                : DEFAULT_CAPACITY;

        // If the minimum capacity is greater than the existing maximum capacity
        if (minCapacity > minExpand) {
            // Ensure the capacity is sufficient according to the required minimum capacity
            ensureExplicitCapacity(minCapacity);
        }
    }


    // Calculate the required capacity based on the given minimum capacity and the current array elements.
    private static int calculateCapacity(Object[] elementData, int minCapacity) {
        // If the current array element is an empty array (initial case), return the larger of the default capacity and the minimum capacity as the required capacity
        if (elementData == DEFAULTCAPACITY_EMPTY_ELEMENTDATA) {
            return Math.max(DEFAULT_CAPACITY, minCapacity);
        }
        // Otherwise, directly return the minimum capacity
        return minCapacity;
    }

    // Ensure the internal capacity reaches the specified minimum capacity.
    private void ensureCapacityInternal(int minCapacity) {
        ensureExplicitCapacity(calculateCapacity(elementData, minCapacity));
    }

    //Determine whether expansion is needed
    private void ensureExplicitCapacity(int minCapacity) {
        modCount++;
        // overflow-conscious code
        if (minCapacity - elementData.length > 0)
            //Call the grow method to perform expansion; calling this method means expansion has already started
            grow(minCapacity);
    }

    /**
     * The maximum array size to allocate
     */
    private static final int MAX_ARRAY_SIZE = Integer.MAX_VALUE - 8;

    /**
     * The core method of ArrayList expansion.
     */
    private void grow(int minCapacity) {
        // oldCapacity is the old capacity, newCapacity is the new capacity
        int oldCapacity = elementData.length;
        //Shift oldCapacity right by one bit, which is equivalent to oldCapacity /2,
        //We know that bitwise operations are much faster than integer division; the result of the entire expression is to update the new capacity to 1.5 times the old capacity,
        int newCapacity = oldCapacity + (oldCapacity >> 1);
        //Then check whether the new capacity is greater than the minimum required capacity; if it is still less than the minimum required capacity, use the minimum required capacity as the new capacity of the array,
        if (newCapacity - minCapacity < 0)
            newCapacity = minCapacity;
        //Then check whether the new capacity exceeds the maximum capacity defined by ArrayList,
        //If it exceeds, call hugeCapacity() to compare minCapacity and MAX_ARRAY_SIZE,
        //If minCapacity is greater than MAX_ARRAY_SIZE, the new capacity is Integer.MAX_VALUE; otherwise, the new capacity is MAX_ARRAY_SIZE.
        if (newCapacity - MAX_ARRAY_SIZE > 0)
            newCapacity = hugeCapacity(minCapacity);
        // minCapacity is usually close to size, so this is a win:
        elementData = Arrays.copyOf(elementData, newCapacity);
    }

    //Compare minCapacity and MAX_ARRAY_SIZE
    private static int hugeCapacity(int minCapacity) {
        if (minCapacity < 0) // overflow
            throw new OutOfMemoryError();
        return (minCapacity > MAX_ARRAY_SIZE) ?
                Integer.MAX_VALUE :
                MAX_ARRAY_SIZE;
    }

    /**
     * Returns the number of elements in this list.
     */
    public int size() {
        return size;
    }

    /**
     * Returns true if this list contains no elements.
     */
    public boolean isEmpty() {
        //Note the difference between = and ==
        return size == 0;
    }

    /**
     * Returns true if this list contains the specified element.
     */
    public boolean contains(Object o) {
        //indexOf() method: returns the index of the first occurrence of the specified element in this list, or -1 if this list does not contain the element
        return indexOf(o) >= 0;
    }

    /**
     * Returns the index of the first occurrence of the specified element in this list, or -1 if this list does not contain the element
     */
    public int indexOf(Object o) {
        if (o == null) {
            for (int i = 0; i < size; i++)
                if (elementData[i] == null)
                    return i;
        } else {
            for (int i = 0; i < size; i++)
                //equals() method comparison
                if (o.equals(elementData[i]))
                    return i;
        }
        return -1;
    }

    /**
     * Returns the index of the last occurrence of the specified element in this list, or -1 if this list does not contain the element..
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
     * Returns a shallow copy of this ArrayList instance. (The elements themselves are not copied.)
     */
    public Object clone() {
        try {
            ArrayList<?> v = (ArrayList<?>) super.clone();
            //The Arrays.copyOf function implements array copying and returns the copied array. The parameters are the array to be copied and the copy length
            v.elementData = Arrays.copyOf(elementData, size);
            v.modCount = 0;
            return v;
        } catch (CloneNotSupportedException e) {
            // This should not happen, because we are cloneable
            throw new InternalError(e);
        }
    }

    /**
     * Returns an array containing all of the elements in this list in proper sequence (from first to last element).
     * The returned array will be "safe" because this list keeps no reference to it.
     * (In other words, this method must allocate a new array).
     * Therefore, the caller is free to modify the structure of the returned array.
     * Note: If the elements are reference types, modifying the contents of the elements will affect the objects in the original list.
     * This method acts as a bridge between array-based and collection-based APIs.
     */
    public Object[] toArray() {
        return Arrays.copyOf(elementData, size);
    }

    /**
     * Returns an array containing all of the elements in this list in proper sequence (from first to last element);
     * The runtime type of the returned array is that of the specified array. If the list fits in the specified array, it is returned therein.
     * Otherwise, a new array is allocated with the runtime type of the specified array and the size of this list.
     * If the list fits in the specified array with room to spare (i.e., the array has more elements than the list), the element in the array immediately following the end of the collection is set to null.
     * (This is useful only in determining the length of the list if the caller knows that the list does not contain any null elements.)
     */
    @SuppressWarnings("unchecked")
    public <T> T[] toArray(T[] a) {
        if (a.length < size)
            // Create a new array of the runtime type, but with the contents of the ArrayList array
            return (T[]) Arrays.copyOf(elementData, size, a.getClass());
        //Call the arraycopy() method provided by System to implement copying between arrays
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
     * Returns the element at the specified position in this list.
     */
    public E get(int index) {
        rangeCheck(index);

        return elementData(index);
    }

    /**
     * Replaces the element at the specified position in this list with the specified element.
     */
    public E set(int index, E element) {
        //Check the index for bounds
        rangeCheck(index);

        E oldValue = elementData(index);
        elementData[index] = element;
        //Return the element originally at this position
        return oldValue;
    }

    /**
     * Appends the specified element to the end of this list.
     */
    public boolean add(E e) {
        ensureCapacityInternal(size + 1);  // Increments modCount!!
        //Here you can see that adding an element to ArrayList is essentially equivalent to assigning a value to the array
        elementData[size++] = e;
        return true;
    }

    /**
     * Inserts the specified element at the specified position in this list.
     * First call rangeCheckForAdd to perform a bounds check on index; then call the ensureCapacityInternal method to ensure capacity is large enough;
     * Then shift all members starting from index one position to the right; insert element at the index position; finally increment size by 1.
     */
    public void add(int index, E element) {
        rangeCheckForAdd(index);

        ensureCapacityInternal(size + 1);  // Increments modCount!!
        //Be sure to look at arraycopy(), the method that implements copying between arrays; below, the arraycopy() method is used to make an array copy itself
        System.arraycopy(elementData, index, elementData, index + 1,
                size - index);
        elementData[index] = element;
        size++;
    }

    /**
     * Removes the element at the specified position in this list. Shifts any subsequent elements to the left (subtracts one from their indices).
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
        //The element removed from the list
        return oldValue;
    }

    /**
     * Removes the first occurrence of the specified element from this list, if it is present. If the list does not contain the element, it is unchanged.
     * Returns true if this list contains the specified element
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
     * This method is a private removal method that skips bounds checking and does not return the removed value.
     */
    private void fastRemove(int index) {
        modCount++;
        int numMoved = size - index - 1;
        if (numMoved > 0)
            System.arraycopy(elementData, index + 1, elementData, index,
                    numMoved);
        elementData[--size] = null; // After removing the element, set the element at that position to null so that the garbage collector (GC) can reclaim the element.
    }

    /**
     * Removes all of the elements from this list.
     */
    public void clear() {
        modCount++;

        // Set the values of all elements in the array to null
        for (int i = 0; i < size; i++)
            elementData[i] = null;

        size = 0;
    }

    /**
     * Appends all of the elements in the specified collection to the end of this list, in the order that they are returned by the specified collection's Iterator.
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
     * Inserts all of the elements in the specified collection into this list, starting at the specified position.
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
     * Removes from this list all of the elements whose index is between fromIndex, inclusive, and toIndex, exclusive.
     * Shifts any subsequent elements to the left (reduces their index).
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
     * Checks if the given index is in range.
     */
    private void rangeCheck(int index) {
        if (index >= size)
            throw new IndexOutOfBoundsException(outOfBoundsMsg(index));
    }

    /**
     * A version of rangeCheck used by add and addAll
     */
    private void rangeCheckForAdd(int index) {
        if (index > size || index < 0)
            throw new IndexOutOfBoundsException(outOfBoundsMsg(index));
    }

    /**
     * Returns IndexOutOfBoundsException detail message
     */
    private String outOfBoundsMsg(int index) {
        return "Index: " + index + ", Size: " + size;
    }

    /**
     * Removes from this list all of its elements that are contained in the specified collection.
     */
    public boolean removeAll(Collection<?> c) {
        Objects.requireNonNull(c);
        //Returns true if this list is modified
        return batchRemove(c, false);
    }

    /**
     * Retains only the elements in this list that are contained in the specified collection.
     * In other words, removes from this list all of its elements that are not contained in the specified collection.
     */
    public boolean retainAll(Collection<?> c) {
        Objects.requireNonNull(c);
        return batchRemove(c, true);
    }


    /**
     * Returns a list iterator over the elements in this list (in proper sequence), starting at the specified position in the list.
     * The specified index indicates the first element that would be returned by an initial call to next. An initial call to previous would return the element with the specified index minus one.
     * The returned list iterator is fail-fast.
     */
    public ListIterator<E> listIterator(int index) {
        if (index < 0 || index > size)
            throw new IndexOutOfBoundsException("Index: " + index);
        return new ListItr(index);
    }

    /**
     * Returns a list iterator over the elements in this list (in proper sequence).
     * The returned list iterator is fail-fast.
     */
    public ListIterator<E> listIterator() {
        return new ListItr(0);
    }

    /**
     * Returns an iterator over the elements in this list in proper sequence.
     * The returned iterator is fail-fast.
     */
    public Iterator<E> iterator() {
        return new Itr();
    }
```

I'm ready to translate, but the content between the `` and `` tags is empty, so there's nothing to translate. Please provide the Simplified Chinese Markdown you'd like me to translate.

## Analysis of ArrayList Expansion Mechanism

### Starting with ArrayList's Constructors

ArrayList can be initialized in three ways. The constructor source code is as follows (JDK8):

```java
/**
 * Default initial capacity size
 */
private static final int DEFAULT_CAPACITY = 10;

private static final Object[] DEFAULTCAPACITY_EMPTY_ELEMENTDATA = {};

/**
 * Default constructor, constructs an empty list with an initial capacity of 10 (no-argument constructor)
 */
public ArrayList() {
    this.elementData = DEFAULTCAPACITY_EMPTY_ELEMENTDATA;
}

/**
 * Constructor with an initial capacity parameter. (The user specifies the capacity)
 */
public ArrayList(int initialCapacity) {
    if (initialCapacity > 0) {//Initial capacity greater than 0
        //Create an array of size initialCapacity
        this.elementData = new Object[initialCapacity];
    } else if (initialCapacity == 0) {//Initial capacity equal to 0
        //Create an empty array
        this.elementData = EMPTY_ELEMENTDATA;
    } else {//Initial capacity less than 0, throw an exception
        throw new IllegalArgumentException("Illegal Capacity: " + initialCapacity);
    }
}


/**
 *Constructs a list containing the elements of the specified collection, which are returned in order by the collection's iterator
 *If the specified collection is null, throws NullPointerException.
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

Careful readers will surely notice: **When an `ArrayList` is created with the no-argument constructor, what is actually initialized and assigned is an empty array. Capacity is only truly allocated when elements are actually added to the array. That is, when the first element is added to the array, the array capacity is expanded to 10.** We will cover this point below when we analyze `ArrayList` expansion!

> Supplement: In JDK6, when a no-argument `ArrayList` object is created with `new`, an `Object[]` array `elementData` with length 10 is directly created.

### Analyzing the ArrayList Expansion Mechanism Step by Step

Here we analyze using an `ArrayList` created with the no-argument constructor as an example.

#### add Method

```java
/**
* Appends the specified element to the end of this list.
*/
public boolean add(E e) {
    // Before adding an element, first call the ensureCapacityInternal method
    ensureCapacityInternal(size + 1);  // Increments modCount!!
    // Here you can see that adding an element to ArrayList is essentially equivalent to assigning a value to the array
    elementData[size++] = e;
    return true;
}
```

**Note**: JDK11 removed the `ensureCapacityInternal()` and `ensureExplicitCapacity()` methods

The source code of the `ensureCapacityInternal` method is as follows:

```java
// Calculate the required capacity based on the given minimum capacity and the current array elements.
private static int calculateCapacity(Object[] elementData, int minCapacity) {
    // If the current array element is an empty array (initial case), return the larger of the default capacity and the minimum capacity as the required capacity
    if (elementData == DEFAULTCAPACITY_EMPTY_ELEMENTDATA) {
        return Math.max(DEFAULT_CAPACITY, minCapacity);
    }
    // Otherwise, directly return the minimum capacity
    return minCapacity;
}

// Ensure the internal capacity reaches the specified minimum capacity.
private void ensureCapacityInternal(int minCapacity) {
    ensureExplicitCapacity(calculateCapacity(elementData, minCapacity));
}
```

The `ensureCapacityInternal` method is very simple; internally it directly calls the `ensureExplicitCapacity` method:

```java
//Determine whether expansion is needed
private void ensureExplicitCapacity(int minCapacity) {
    modCount++;
    //Determine whether the current array capacity is sufficient to store minCapacity elements
    if (minCapacity - elementData.length > 0)
        //Call the grow method to expand the capacity
        grow(minCapacity);
}
```

Let's analyze it carefully:

- When we `add` the 1st element into the `ArrayList`, `elementData.length` is 0 (because it is still an empty list). Because the `ensureCapacityInternal()` method has been executed, `minCapacity` is now 10. At this point, `minCapacity - elementData.length > 0` holds, so the `grow(minCapacity)` method is entered.
- When `add` the 2nd element, `minCapacity` is 2. At this point `elementData.length`(容量) has already been expanded to `10` after adding the first element. At this point, `minCapacity - elementData.length > 0` does not hold, so the `grow(minCapacity)` method will not be entered (executed).
- When adding the 3rd, 4th ... up to the 10th element, the grow method is still not executed, and the array capacity is 10.

Until the 11th element is added, `minCapacity` (which is 11) is greater than `elementData.length` (which is 10). The `grow` method is entered to perform expansion.

#### grow Method

```java
/**
 * The maximum array size to allocate
 */
private static final int MAX_ARRAY_SIZE = Integer.MAX_VALUE - 8;

/**
 * The core method of ArrayList expansion.
 */
private void grow(int minCapacity) {
    // oldCapacity is the old capacity, newCapacity is the new capacity
    int oldCapacity = elementData.length;
    // Shift oldCapacity right by one bit, which is equivalent to oldCapacity /2,
    // We know that bitwise operations are much faster than integer division; the result of the entire expression is to update the new capacity to 1.5 times the old capacity,
    int newCapacity = oldCapacity + (oldCapacity >> 1);

    // Then check whether the new capacity is greater than the minimum required capacity; if it is still less than the minimum required capacity, use the minimum required capacity as the new capacity of the array,
    if (newCapacity - minCapacity < 0)
        newCapacity = minCapacity;

    // If the new capacity is greater than MAX_ARRAY_SIZE, enter (execute) the `hugeCapacity()` method to compare minCapacity and MAX_ARRAY_SIZE,
    // If minCapacity is greater than the maximum capacity, the new capacity is `Integer.MAX_VALUE`; otherwise, the new capacity is MAX_ARRAY_SIZE, which is `Integer.MAX_VALUE - 8`.
    if (newCapacity - MAX_ARRAY_SIZE > 0)
        newCapacity = hugeCapacity(minCapacity);

    // minCapacity is usually close to size, so this is a win:
    elementData = Arrays.copyOf(elementData, newCapacity);
}
```

**`int newCapacity = oldCapacity + (oldCapacity >> 1)`, so after each expansion the capacity of ArrayList becomes about 1.5 times the original (if oldCapacity is even, it is exactly 1.5 times; otherwise it is about 1.5 times)!** The result differs for odd and even values, for example: 10+10/2 = 15, 33+33/2=49. If it is odd, the decimal is discarded.

> ">>" (shift operator): >>1 shifting right by one bit is equivalent to dividing by 2, and shifting right by n bits is equivalent to dividing by 2 to the nth power. Here oldCapacity is clearly shifted right by 1 bit, so it is equivalent to oldCapacity /2. For binary operations on large data, shift operators are much faster than ordinary operators, because the program only moves bits and does not calculate, thus improving efficiency and saving resources.

**Let's further explore the `grow()` method through examples:**

- When `add` the 1st element, `oldCapacity` is 0. After comparison, the first if condition holds, and `newCapacity = minCapacity` (which is 10). But the second if condition will not hold, that is, `newCapacity` is not greater than `MAX_ARRAY_SIZE`, so the `hugeCapacity` method will not be entered. The array capacity is 10, the `add` method returns true, and size increases to 1.
- When `add` the 11th element and enters the `grow` method, `newCapacity` is 15, which is greater than `minCapacity` (which is 11), so the first if condition does not hold. The new capacity is not greater than the maximum array size, so the `hugeCapacity` method will not be entered. The array capacity is expanded to 15, the add method returns true, and size increases to 11.
- And so on ...

**Here is an important but easily overlooked point of knowledge:**

- The `length` property in Java is for arrays. For example, if you declare an array and want to know the length of this array, you use the length property.
- The `length()` method in Java is for strings. If you want to see the length of this string, you use the `length()` method.
- The `size()` method in Java is for generic collections. If you want to see how many elements this generic collection has, call this method to check!

#### hugeCapacity() Method

From the source code of the `grow()` method above, we know: if the new capacity is greater than `MAX_ARRAY_SIZE`, the `hugeCapacity()` method is entered (executed) to compare `minCapacity` and `MAX_ARRAY_SIZE`. If `minCapacity` is greater than the maximum capacity, then the new capacity is `Integer.MAX_VALUE`; otherwise, the new capacity is `MAX_ARRAY_SIZE`, that is, `Integer.MAX_VALUE - 8`.

```java
private static int hugeCapacity(int minCapacity) {
    if (minCapacity < 0) // overflow
        throw new OutOfMemoryError();
    // Compare minCapacity with MAX_ARRAY_SIZE
    // If minCapacity is larger, use Integer.MAX_VALUE as the size of the new array
    // If MAX_ARRAY_SIZE is larger, use MAX_ARRAY_SIZE as the size of the new array
    // MAX_ARRAY_SIZE = Integer.MAX_VALUE - 8;
    return (minCapacity > MAX_ARRAY_SIZE) ?
        Integer.MAX_VALUE :
        MAX_ARRAY_SIZE;
}
```

### `System.arraycopy()` and `Arrays.copyOf()` Methods

If we read the source code, we will find that these two methods are called extensively in `ArrayList`. For example: the expansion operation we discussed above, as well as methods such as `add(int index, E element)` and `toArray()`, all use this method!

#### `System.arraycopy()` Method

Source code:

```java
    // We found that arraycopy is a native method. Next, we will explain the specific meaning of each parameter.
    /**
    *   Copy an array
    * @param src the source array
    * @param srcPos the starting position in the source array
    * @param dest the destination array
    * @param destPos the starting position in the destination array
    * @param length the number of array elements to be copied
    */
    public static native void arraycopy(Object src,  int  srcPos,
                                        Object dest, int destPos,
                                        int length);
```

Scenario:

```java
    /**
     * Inserts the specified element at the specified position in this list.
     *First call rangeCheckForAdd to perform a bounds check on index; then call the ensureCapacityInternal method to ensure capacity is large enough;
     *Then shift all members starting from index one position to the right; insert element at the index position; finally increment size by 1.
     */
    public void add(int index, E element) {
        rangeCheckForAdd(index);

        ensureCapacityInternal(size + 1);  // Increments modCount!!
        //The arraycopy() method copies the array into itself
        //elementData: source array; index: starting position in the source array; elementData: destination array; index + 1: starting position in the destination array; size - index: number of array elements to be copied;
        System.arraycopy(elementData, index, elementData, index + 1, size - index);
        elementData[index] = element;
        size++;
    }
```

Let's write a simple method to test the following:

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

Result:

```plain
0 1 99 2 3 0 0 0 0 0
```

#### `Arrays.copyOf()` Method

Source code:

```java
    public static int[] copyOf(int[] original, int newLength) {
      // Allocate a new array
        int[] copy = new int[newLength];
  // Call System.arraycopy to copy the data from the source array and return the new array
        System.arraycopy(original, 0, copy, 0,
                         Math.min(original.length, newLength));
        return copy;
    }
```

Scenario:

```java
   /**
     Returns an array containing all elements in this list in the correct order (from the first to the last element); the runtime type of the returned array is the runtime type of the specified array.
     */
    public Object[] toArray() {
    //elementData: the array to be copied; size: the length to be copied
        return Arrays.copyOf(elementData, size);
    }
```

Personally, I think the `Arrays.copyOf()` method is mainly used to expand the capacity of the original array. The test code is as follows:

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

Result:

```plain
10
```

#### Connection and difference between the two

**Connection:**

Looking at the source code of both, you can find that `copyOf()` actually calls the `System.arraycopy()` method internally.

**Difference:**

`arraycopy()` requires a target array, copying the original array into an array you define yourself or into the original array, and you can choose the starting point and length of the copy as well as the position in the new array. `copyOf()` automatically creates a new array internally and returns that array.

### The `ensureCapacity` method

In the `ArrayList` source code there is an `ensureCapacity` method — I wonder if you have noticed it. This method is never called internally by `ArrayList`, so it is obviously provided for users to call. So what does this method do?

```java
    /**
    Increases the capacity of this ArrayList instance, if necessary, to ensure that it can hold at least the number of elements specified by the minimum capacity argument.
     *
     * @param   minCapacity   the desired minimum capacity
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

Theoretically, it is best to use the `ensureCapacity` method before adding a large number of elements to `ArrayList`, to reduce the number of incremental reallocations.

We actually test the effect of this method with the following code:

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
    System.out.println("Before using the ensureCapacity method:"+(endTime - startTime));

  }
}
```

Run result:

```plain
Before using the ensureCapacity method: 2158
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
        System.out.println("After using the ensureCapacity method:"+(endTime1 - startTime1));
    }
}
```

Run result:

```plain
After using the ensureCapacity method: 1773
```

From the run results, we can see that using the `ensureCapacity` method before adding a large number of elements to `ArrayList` can improve performance. However, this performance gap is almost negligible. Moreover, it is simply impossible in a real project to add so many elements to `ArrayList`.
